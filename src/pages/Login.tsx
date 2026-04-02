import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/authContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import logo from "@/assets/logo.png";
import waterBg from "@/assets/water-bg.jpg";
import { Droplets, LogIn, UserPlus } from "lucide-react";

export default function Login() {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (isSignup) {
      if (!name.trim()) { setError("Name is required"); return; }
      const ok = signup(name, email, password);
      if (!ok) { setError("Email already registered"); return; }
    } else {
      const ok = login(email, password);
      if (!ok) { setError("Invalid email or password"); return; }
    }
    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <img src={waterBg} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-br from-foreground/70 via-foreground/50 to-accent/40" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        <div className="glass-panel rounded-2xl p-8 space-y-6">
          <div className="text-center space-y-3">
            <img src={logo} alt="BlueVigil" className="w-16 h-16 mx-auto" />
            <h1 className="text-2xl font-heading font-bold water-gradient-text">BlueVigil</h1>
            <p className="text-sm text-muted-foreground">Predictive Water Quality Monitoring</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Enter your name" required />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required minLength={4} />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full water-gradient text-primary-foreground font-semibold">
              {isSignup ? <><UserPlus className="mr-2 h-4 w-4" /> Create Account</> : <><LogIn className="mr-2 h-4 w-4" /> Sign In</>}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
            <button onClick={() => { setIsSignup(!isSignup); setError(""); }} className="text-primary font-medium hover:underline">
              {isSignup ? "Sign In" : "Sign Up"}
            </button>
          </p>
        </div>
      </motion.div>

      {/* Decorative bubbles */}
      {[...Array(5)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full water-gradient opacity-20"
          style={{ width: 20 + i * 15, height: 20 + i * 15, left: `${15 + i * 18}%`, bottom: `${10 + i * 12}%` }}
          animate={{ y: [-10, 10, -10], opacity: [0.1, 0.3, 0.1] }}
          transition={{ duration: 3 + i, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
