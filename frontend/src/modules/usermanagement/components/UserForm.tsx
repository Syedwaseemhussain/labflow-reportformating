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
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/components/ui/use-toast"; // Corrected import path
import { apiClient } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { User, Mail, Key, Phone, CheckCircle, UserCircle, XCircle } from "lucide-react"; // Added icons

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
  onCancel?: () => void; // Optional cancel handler
}

export default function UserForm({
  roles,
  defaultValues,
  onSuccess,
  onCancel,
}: UserFormProps) {
  const { toast } = useToast();
  const isEdit = Boolean(defaultValues?._id);

  const resolver: ZodType<UserFormValues> = isEdit ? editSchema : createSchema;

  const form = useForm<UserFormValues>({
    resolver: zodResolver(resolver),
    mode: "onBlur", // Keep onBlur for better UX, validates when field loses focus
    defaultValues: {
      name: defaultValues?.name ?? "",
      email: defaultValues?.email ?? "",
      mobile: defaultValues?.mobile ?? "",
      role:
        typeof defaultValues?.role === "object" && defaultValues.role !== null
          ? (defaultValues.role as { _id: string })._id
          : (defaultValues?.role as string) ?? "",
      status: defaultValues?.status ?? "active",
      ...(isEdit ? {} : { password: "" }),
    },
  });

  useEffect(() => {
    // Reset form when defaultValues change, especially for edit mode
    // This handles cases where the selected user to edit changes
    const resetValues = {
        name: defaultValues?.name ?? "",
        email: defaultValues?.email ?? "",
        mobile: defaultValues?.mobile ?? "",
        role:
            typeof defaultValues?.role === "object" && defaultValues.role !== null
            ? (defaultValues.role as { _id: string })._id
            : (defaultValues?.role as string) ?? "",
        status: defaultValues?.status ?? "active",
        ...(isEdit ? {} : { password: "" }),
    };
    form.reset(resetValues);
  }, [defaultValues, form, isEdit]);


  const onSubmit = async (values: UserFormValues) => {
    try {
      const payload: any = { ...values };
      if (isEdit && 'password' in payload && !payload.password) { // Only delete password if it's empty in edit mode
        delete payload.password;
      } else if (isEdit && !('password' in values)) { // If password was never part of the form values in edit
        delete payload.password;
      }


      const method = isEdit ? "patch" : "post";
      const url = isEdit ? `/users/${defaultValues!._id}` : `/users/create-staff`;
      const token = localStorage.getItem("labflow_token");

      await apiClient[method](url, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({ title: isEdit ? "User Updated Successfully" : "User Created Successfully" , description: `User ${payload.name} has been ${isEdit ? 'updated' : 'created'}.`});
      onSuccess();
      form.reset(); // Reset form after successful submission
    } catch (err: any) {
      toast({
        title: "Operation Failed",
        description: err?.response?.data?.message || "An unexpected error occurred.",
        variant: "destructive"
      });
    }
  };

  return (

    <Card className="w-full max-w-lg mx-auto shadow-lg">
      <CardHeader className="bg-muted/30">
        <CardTitle className="text-2xl text-primary flex items-center">
          <UserCircle className="mr-2 h-6 w-6" />
          {isEdit ? "Edit User" : "Create New User"}
        </CardTitle>
        <CardDescription>
          {isEdit ? "Update the details for this user." : "Fill in the form to add a new user."}
        </CardDescription>
      </CardHeader>
      <ScrollArea className="h-[350px] w-full rounded-md border p-1">
      <CardContent className="pt-6">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6"
          >
            <FormField
              name="name"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-semibold">Full Name</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="e.g., John Doe" {...field} className="pl-10" />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="email"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-semibold">Email Address</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input type="email" placeholder="e.g., user@example.com" {...field} className="pl-10" />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="mobile"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-semibold">Mobile Number</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="e.g., 03001234567" {...field} className="pl-10" />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                name="role"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">Assign Role</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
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

              <FormField
                name="status"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">Account Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">
                          <div className="flex items-center">
                            <CheckCircle className="mr-2 h-4 w-4 text-green-500" /> Active
                          </div>
                        </SelectItem>
                        <SelectItem value="inactive">
                          <div className="flex items-center">
                            <XCircle className="mr-2 h-4 w-4 text-red-500" /> Inactive
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {!isEdit && (
              <FormField
                name="password"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-semibold">Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input type="password" placeholder="Create a strong password" {...field} className="pl-10" />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="flex justify-end pt-4 space-x-3">
              {onCancel && (
                <Button type="button" variant="outline" onClick={onCancel} disabled={form.formState.isSubmitting}>
                  Cancel
                </Button>
              )}
              <Button type="submit" disabled={form.formState.isSubmitting} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                {form.formState.isSubmitting
                  ? (isEdit ? "Updating..." : "Creating...")
                  : (isEdit ? "Update User" : "Create User")}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
      </ScrollArea>
    </Card>
  );
}
