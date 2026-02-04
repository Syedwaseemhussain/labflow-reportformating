// components/SessionManager.tsx
import React, { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';

interface Session {
    sessionId: string;
    deviceName: string;
    ipAddress: string;
    lastUsedAt: Date;
    createdAt: Date;
    isCurrent: boolean;
}

export function SessionManager() {
    const [sessions, setSessions] = useState<Session[]>([]);

    useEffect(() => {
        loadSessions();
    }, []);

    const loadSessions = async () => {
        const res = await apiClient.get('/auth/sessions');
        setSessions(res.data);
    };

    const revokeSession = async (sessionId: string) => {
        await apiClient.delete(`/auth/sessions/${sessionId}`);
        loadSessions();
    };

    const logoutAllDevices = async () => {
        await apiClient.post('/auth/logout-all');
        window.location.href = '/login';
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold">Active Sessions</h2>
                <Button variant="destructive" onClick={logoutAllDevices}>
                    Logout All Devices
                </Button>
            </div>

            <div className="space-y-2">
                {sessions.map((session) => (
                    <div
                        key={session.sessionId}
                        className="flex justify-between items-center p-4 border rounded"
                    >
                        <div>
                            <p className="font-medium">
                                {session.deviceName}
                                {session.isCurrent && (
                                    <span className="ml-2 text-green-600">(Current)</span>
                                )}
                            </p>
                            <p className="text-sm text-gray-500">
                                IP: {session.ipAddress} • Last used:{' '}
                                {new Date(session.lastUsedAt).toLocaleString()}
                            </p>
                        </div>
                        {!session.isCurrent && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => revokeSession(session.sessionId)}
                            >
                                Revoke
                            </Button>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}