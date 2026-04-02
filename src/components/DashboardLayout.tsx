import { useAuth } from "@/lib/authContext";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Droplets, FlaskConical, Image, Map, LogOut, Menu, X, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import logo from "@/assets/logo.png";
import waterBg from "@/assets/water-bg.jpg";

const navItems = [
  { to: "/dashboard", icon: FlaskConical, label: "Parameter Analysis" },
  { to: "/dashboard/image", icon: Image, label: "Image Analysis" },
  { to: "/dashboard/heatmap", icon: Map, label: "Heatmap" },
  { to: "/dashboard/reports", icon: FileText, label: "Reports" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => { logout(); navigate("/"); };

  return (
    <div className="min-h-screen flex relative">
      {/* Background */}
      <img src={waterBg} alt="" className="fixed inset-0 w-full h-full object-cover opacity-10 pointer-events-none" />

      {/* Mobile overlay */}
      {sidebarOpen && <div className="fixed inset-0 bg-foreground/40 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <aside className={`fixed lg:sticky top-0 left-0 h-screen w-64 z-40 flex flex-col transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"} bg-sidebar text-sidebar-foreground`}>
        <div className="p-5 flex items-center gap-3 border-b border-sidebar-border">
          <img src={logo} alt="BlueVigil" className="w-9 h-9" />
          <span className="text-lg font-heading font-bold">BlueVigil</span>
          <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}><X className="h-5 w-5" /></button>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(item => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${active ? "bg-sidebar-primary text-sidebar-primary-foreground" : "hover:bg-sidebar-accent text-sidebar-foreground/70 hover:text-sidebar-foreground"}`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full water-gradient flex items-center justify-center text-sm font-bold text-primary-foreground">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-xs text-sidebar-foreground/50 truncate">{user?.email}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent">
            <LogOut className="mr-2 h-4 w-4" /> Sign Out
          </Button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 relative z-10 min-h-screen">
        <header className="sticky top-0 z-20 glass-panel border-b px-4 py-3 flex items-center gap-3 lg:px-6">
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}><Menu className="h-5 w-5" /></button>
          <h2 className="font-heading font-semibold text-lg">
            {navItems.find(n => n.to === location.pathname)?.label || "Dashboard"}
          </h2>
        </header>
        <div className="p-4 lg:p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
