// src/components/UserForm.tsx
import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z, ZodType } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";

// 1) Shared fields only
const baseSchema = z.object({
  name:   z.string().min(1, "Name is required"),
  email:  z.string().email("Invalid email"),
  mobile: z.string().regex(/^03\d{9}$/, "Must be a valid PK mobile"),
  role:   z.string().min(1, "Select a role"),
  status: z.enum(["active", "inactive"]),
});

// 2) Create requires password
const createSchema = baseSchema.extend({
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// 3) Edit omits password entirely
const editSchema = baseSchema;

export type UserFormValues = z.infer<typeof createSchema>;

interface UserFormProps {
  roles: { _id: string; name: string }[];
  defaultValues?: Partial<UserFormValues> & { _id?: string };
  onSuccess: () => void;
}

export default function UserForm({
  roles,
  defaultValues,
  onSuccess,
}: UserFormProps) {
  const { toast } = useToast();
  const isEdit = Boolean(defaultValues?._id);

  // pick resolver based on mode
  const resolver: ZodType<UserFormValues> = isEdit ? editSchema : createSchema;

  const form = useForm<UserFormValues>({
    resolver: zodResolver(resolver),
    mode: "onBlur",
    defaultValues: {
      name:   defaultValues?.name   ?? "",
      email:  defaultValues?.email  ?? "",
      mobile: defaultValues?.mobile ?? "",
      role:
        typeof defaultValues?.role === "object"
          ? defaultValues.role._id
          : (defaultValues?.role as string) ?? "",
      status: defaultValues?.status ?? "active",
      // only create mode gets password default
      ...(isEdit ? {} : { password: "" }),
    },
  });

  // reset when defaultValues change
  useEffect(() => {
    if (isEdit && defaultValues) {
      form.reset({
        name:   defaultValues.name   ?? "",
        email:  defaultValues.email  ?? "",
        mobile: defaultValues.mobile ?? "",
        role:
          typeof defaultValues.role === "object"
            ? defaultValues.role._id
            : (defaultValues.role as string) ?? "",
        status: defaultValues.status ?? "active",
      });
    }
  }, [isEdit, defaultValues, form]);

  const onSubmit = async (values: UserFormValues) => {
    try {
      const payload: any = { ...values };
      if (isEdit) delete payload.password;

      const method = isEdit ? "patch" : "post";
      const url = isEdit ? `/users/${defaultValues!._id}` : `/users`;

      await apiClient[method](url, payload);
      toast({ title: isEdit ? "User updated" : "User created" });
      onSuccess();
    } catch (err: any) {
      toast({ title: "Error", description: err.message });
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col space-y-4"
      >
        {/* Name */}
        <FormField
          name="name"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="Full name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Email */}
        <FormField
          name="email"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder="name@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Mobile */}
        <FormField
          name="mobile"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mobile</FormLabel>
              <FormControl>
                <Input placeholder="03XX-XXXXXXX" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Role */}
        <FormField
          name="role"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Role</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {roles.map((r) => (
                    <SelectItem key={r._id} value={r._id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Status */}
        <FormField
          name="status"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Password (only on create) */}
        {!isEdit && (
          <FormField
            name="password"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input type="password" placeholder="••••••" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {/* Submit */}
        <div className="flex justify-end pt-4">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {isEdit ? "Update User" : "Create User"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
