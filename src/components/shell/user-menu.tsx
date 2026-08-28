"use client";

import { ChevronDown, LogOut, Settings, UserCog } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "next/navigation";
import { useCurrentUser, useLogout } from "@/api/hooks";

const ROLE_LABEL: Record<string, string> = {
  investigator: "محقق",
  analyst: "محلل",
  soc_analyst: "محلل عمليات أمنية",
  supervisor: "مشرف",
  admin: "مدير النظام",
  auditor: "مدقق",
};

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("");
}

export function UserMenu() {
  const { data: user } = useCurrentUser();
  const logout = useLogout();
  const router = useRouter();
  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-md px-1.5 py-1 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
        <Avatar className="size-7">
          <AvatarFallback>{initials(user.name)}</AvatarFallback>
        </Avatar>
        <div className="hidden flex-col items-start leading-tight sm:flex">
          <span className="text-xs font-medium text-foreground">{user.name}</span>
          <span className="text-2xs text-muted-foreground">{ROLE_LABEL[user.role] ?? user.role}</span>
        </div>
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[14rem]">
        <DropdownMenuLabel>
          <span className="technical-value normal-case tracking-normal">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <UserCog className="size-4" />
            الملف الشخصي
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings className="size-4" />
            الإعدادات
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-danger focus:bg-danger-subtle focus:text-danger-subtle-foreground"
          onSelect={async () => {
            await logout();
            router.push("/login");
          }}
        >
          <LogOut className="size-4" />
          تسجيل الخروج
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
