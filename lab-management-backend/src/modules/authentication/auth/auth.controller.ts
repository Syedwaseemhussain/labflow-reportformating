import { Body, Controller, Post, Res, Req, UnauthorizedException, Get, Delete, Param, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { Throttle } from '@nestjs/throttler';
import { Public } from '@/shared/common/decorators/public.decorator';
import { Response, Request, CookieOptions } from 'express';
import { LoginDto } from '../dto/login.dto';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';


interface UserPayload {
  _id: string;
  email: string;
  role: string;
  labId?: string;
}

interface AuthenticatedRequest extends Request {
  user: UserPayload;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  private parseExpiryToMs(expiry: string): number {
    const unit = expiry.slice(-1);
    const value = parseInt(expiry.slice(0, -1), 10);

    switch (unit) {
      case 'm': return value * 60 * 1000;
      case 'h': return value * 60 * 60 * 1000;
      case 'd': return value * 24 * 60 * 60 * 1000;
      default: return 150 * 60 * 1000; // default 150 min
    }
  }

  // -------------------------
  // Cookie helpers (Controller-level)
  // -------------------------
  private setAuthCookies(res: Response, accessToken: string, refreshToken: string, isAdmin: boolean,
  ) {
    const isProd = process.env.NODE_ENV === 'production';
    const sameSite: CookieOptions['sameSite'] = isProd ? 'none' : 'lax';
    const accessExpiryMs = this.parseExpiryToMs(process.env.JWT_ACCESS_EXPIRES || '150m');
    const refreshExpiryMs = this.parseExpiryToMs(process.env.JWT_REFRESH_EXPIRES || '7d');

    const cookieOptions: CookieOptions = {
      httpOnly: true,
      secure: isProd,
      sameSite,
      domain: isProd ? (process.env.COOKIE_DOMAIN || '.nurrix.com') : undefined,
      path: '/',
    };
    const prefix = isAdmin ? 'admin_' : '';

    res.cookie(`${prefix}accessToken`, accessToken, {
      ...cookieOptions,
      maxAge: accessExpiryMs,
    });

    res.cookie(`${prefix}refreshToken`, refreshToken, {
      ...cookieOptions,
      maxAge: refreshExpiryMs,
    });
  }

  private clearAuthCookies(res: Response, isAdmin: boolean) {
    const isProd = process.env.NODE_ENV === 'production';
    const sameSite: CookieOptions['sameSite'] = isProd ? 'none' : 'lax';

    const prefix = isAdmin ? 'admin_' : '';
    const clearOptions: CookieOptions = {
      httpOnly: true,
      secure: isProd,
      sameSite,
      domain: isProd ? (process.env.COOKIE_DOMAIN || '.nurrix.com') : undefined,
      path: '/',
    };

    res.clearCookie(`${prefix}accessToken`, clearOptions);
    res.clearCookie(`${prefix}refreshToken`, clearOptions);
  }


  // -------------------------
  // LOGIN
  // -------------------------
  @Throttle({ default: { limit: 5, ttl: 60 } })
  @Public()
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {

    // ✅ Extract device context
    const context = {
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'],
      deviceId: req.headers['x-device-id'] as string,
    };
    const result = await this.authService.login(dto.email, dto.password, context);

    this.setAuthCookies(
      res,
      result.accessToken,
      result.refreshToken,
      result.sessionType === 'superadmin',
    );

    // // ✅ Set sessionId cookie for lab users
    // if (result.sessionId) {
    //   res.cookie('sessionId', result.sessionId, {
    //     httpOnly: true,
    //     sameSite: 'lax' as const,
    //     maxAge: 7 * 24 * 60 * 60 * 1000,
    //     path: '/',
    //   });
    // }

    return { user: result.user };
  }

  // -------------------------
  // REFRESH TOKEN
  // -------------------------
  @Throttle({ default: { limit: 30, ttl: 60 } })
  @Public()
  @Post('refresh-token')
  async refreshToken(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const isAdmin = Boolean(req.cookies?.admin_refreshToken);
    const refreshToken = isAdmin
      ? req.cookies.admin_refreshToken
      : req.cookies.refreshToken;

    const accessExpiryMs = this.parseExpiryToMs(process.env.JWT_ACCESS_EXPIRES || '150m');


    if (!refreshToken) throw new UnauthorizedException();

    const result = await this.authService.refreshToken(refreshToken);

    if ('refreshToken' in result && result.refreshToken) {
      this.setAuthCookies(res, result.accessToken, result.refreshToken, isAdmin);
    } else {
      // Grace case → only update access token
      const isProd = process.env.NODE_ENV === 'production';
      const sameSite: CookieOptions['sameSite'] = isProd ? 'none' : 'lax';

      const cookieOptions: CookieOptions = {
        httpOnly: true,
        secure: isProd,
        sameSite,
        domain: isProd ? (process.env.COOKIE_DOMAIN || '.nurrix.com') : undefined,
        path: '/',
      };

      res.cookie(`${isAdmin ? 'admin_' : ''}accessToken`, result.accessToken, {
        ...cookieOptions,
        maxAge: accessExpiryMs,
      });
    }
    return { success: true };
  }


  // -------------------------
  // LOGOUT
  // -------------------------
  @Post('logout')
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ) {
    const isAdmin = Boolean(req.cookies?.admin_refreshToken);
    const refreshToken = isAdmin
      ? req.cookies.admin_refreshToken
      : req.cookies.refreshToken;

    if (refreshToken) {
      await this.authService.logoutByRefreshToken(refreshToken);
    }

    // 🔥 clear BOTH admin + lab cookies
    this.clearAuthCookies(res, false); // lab
    this.clearAuthCookies(res, true);  // admin

    // legacy cleanup (safe)
    res.clearCookie('sessionId', { path: '/' });

    return { success: true };
  }


  // ✅ New: Logout all devices
  @Post('logout-all')
  @UseGuards(JwtAuthGuard)
  async logoutAll(@Req() req: Request) {
    const userId = (req as AuthenticatedRequest).user._id;
    await this.authService.logoutAllDevices(userId);
    return { success: true };
  }

  // ✅ New: Get active sessions
  @Get('sessions')
  @UseGuards(JwtAuthGuard)
  async getSessions(@Req() req: Request) {
    const userId = (req as AuthenticatedRequest).user._id;
    const isAdmin = Boolean(req.cookies?.admin_refreshToken);
    const refreshToken = isAdmin ? req.cookies.admin_refreshToken : req.cookies.refreshToken;

    if (!refreshToken) throw new UnauthorizedException('Authentication required');

    let currentSessionId: string | null = null;

    if (refreshToken) {
      try {
        const secret = isAdmin ? process.env.ADMIN_JWT_REFRESH_SECRET : process.env.JWT_REFRESH_SECRET;
        const payload = this.authService['jwtService'].verify(refreshToken, { secret }) as any;
        
        if (payload?.typ === 'refresh' && payload?.sessionId) {
          currentSessionId = payload.sessionId;
        }
      } catch { }
    }

    const sessions = await this.authService.getActiveSessions(userId);

    return sessions.map(s => ({
      ...s,
      isCurrent: !!currentSessionId && s.sessionId === currentSessionId,
    }));
  }


  // ✅ New: Revoke specific session
  @Delete('sessions/:sessionId')
  @UseGuards(JwtAuthGuard)
  async revokeSession(
    @Param('sessionId') sessionId: string,
    @Req() req: Request,
  ) {
    const userId = (req as AuthenticatedRequest).user._id;

    // Verify session belongs to user
    const sessions = await this.authService.getActiveSessions(userId);
    const session = sessions.find(s => s.sessionId === sessionId);

    if (!session) {
      throw new UnauthorizedException('Session not found');
    }

    await this.authService.logout(sessionId);
    return { success: true };
  }
}
