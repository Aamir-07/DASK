import { Bell, Menu, Search } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/store/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDataStore } from "@/store/data";
import { useState } from "react";

interface Props {
  onMenuClick: () => void;
}

export const Navbar = ({ onMenuClick }: Props) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initials = user?.name?.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase() ?? "U";
  
  const [search, setSearch] = useState("");
  const { tasks, subjects } = useDataStore();
  const searchResults = [
    ...tasks.filter(t => t.title.toLowerCase().includes(search.toLowerCase())).map(t => ({ id: t.id, name: t.title, type: "task" })),
    ...subjects.filter(s => s.name.toLowerCase().includes(search.toLowerCase())).map(s => ({ id: s.id, name: s.name, type: "subject" })),
  ].slice(0, 5);

  return (
    <header className="sticky top-0 z-20 h-16 glass border-b border-border flex items-center gap-3 px-4 lg:px-6">
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 rounded-md hover:bg-muted"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>
      <div className="hidden md:flex items-center flex-1 max-w-md relative">
        <Search className="absolute left-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search subjects, tasks…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 h-10 bg-muted/50 border-transparent focus-visible:bg-background"
        />
        {search && (
          <div className="absolute top-12 left-0 right-0 bg-popover border border-border rounded-xl shadow-lg p-2 z-50 max-h-64 overflow-y-auto">
            {searchResults.length > 0 ? (
              searchResults.map(res => (
                <button
                  key={res.id}
                  onClick={() => { navigate(res.type === "task" ? "/planner" : "/dashboard"); setSearch(""); }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-muted rounded-md transition-colors"
                >
                  <p className="font-medium">{res.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{res.type}</p>
                </button>
              ))
            ) : (
              <p className="p-3 text-sm text-center text-muted-foreground">No results found.</p>
            )}
          </div>
        )}
      </div>
      <div className="flex-1 md:hidden" />
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative rounded-full">
              <Bell className="h-5 w-5" />
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-danger" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64 p-2">
            <DropdownMenuLabel>Notifications</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="py-2 px-2 text-sm">
              <p className="font-semibold text-xs text-primary mb-1">System</p>
              <p className="text-muted-foreground">Your daily plan has been generated.</p>
            </div>
            <DropdownMenuSeparator />
            <div className="py-2 px-2 text-sm text-center text-muted-foreground">
              No other new notifications.
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 p-1 rounded-full hover:bg-muted transition-colors">
              <div className="h-9 w-9 rounded-full bg-gradient-brand grid place-items-center text-primary-foreground font-semibold text-sm ring-2 ring-background">
                {initials}
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="font-semibold">{user?.name ?? "User"}</span>
                <span className="text-xs text-muted-foreground font-normal">{user?.email}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate("/settings")}>Profile</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/settings")}>Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                logout();
                navigate("/login");
              }}
              className="text-danger"
            >
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};