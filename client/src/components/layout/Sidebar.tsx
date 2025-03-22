import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { 
  HomeIcon, 
  ClipboardIcon, 
  BarChart2Icon, 
  UsersIcon, 
  PlusIcon, 
  ActivityIcon, 
  SettingsIcon,
  MenuIcon,
  LightbulbIcon
} from "lucide-react";
import UserAvatar from "@/components/common/UserAvatar";
import { cn } from "@/lib/utils";

export default function Sidebar() {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };
  
  // Close mobile menu on location change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location]);
  
  // Close mobile menu on window resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsMobileMenuOpen(false);
      }
    };
    
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  
  const isActive = (path: string) => {
    return location === path || (path !== "/" && location.startsWith(path));
  };

  return (
    <aside className="bg-gray-900 text-white w-full md:w-64 md:flex-shrink-0 md:fixed md:h-full z-10">
      <div className="p-4 flex justify-between items-center md:justify-center border-b border-gray-800">
        <div className="flex items-center">
          <LightbulbIcon className="h-8 w-8 text-primary" />
          <span className="ml-2 text-xl font-semibold">QuizMaster</span>
        </div>
        <button 
          className="md:hidden text-gray-300 focus:outline-none" 
          onClick={toggleMobileMenu}
        >
          <MenuIcon className="h-6 w-6" />
        </button>
      </div>
      
      <nav 
        className={cn(
          "py-4 overflow-y-auto h-[calc(100vh-4rem)]",
          isMobileMenuOpen ? "block" : "hidden md:block"
        )}
      >
        <div className="px-4 pb-2 text-xs text-gray-500 uppercase tracking-wider">Main</div>
        
        <Link href="/dashboard">
          <a className={cn(
            "flex items-center px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white transition-colors rounded-md mb-1",
            isActive("/dashboard") || isActive("/") ? "bg-gray-800 text-white" : ""
          )}>
            <HomeIcon className="h-5 w-5 mr-3" />
            Dashboard
          </a>
        </Link>

        <Link href="/quizzes">
          <a className={cn(
            "flex items-center px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white transition-colors rounded-md mb-1",
            isActive("/quizzes") ? "bg-gray-800 text-white" : ""
          )}>
            <ClipboardIcon className="h-5 w-5 mr-3" />
            Quizzes
          </a>
        </Link>

        <Link href="/reports">
          <a className={cn(
            "flex items-center px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white transition-colors rounded-md mb-1",
            isActive("/reports") ? "bg-gray-800 text-white" : ""
          )}>
            <BarChart2Icon className="h-5 w-5 mr-3" />
            Reports
          </a>
        </Link>

        <Link href="/users">
          <a className={cn(
            "flex items-center px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white transition-colors rounded-md mb-1",
            isActive("/users") ? "bg-gray-800 text-white" : ""
          )}>
            <UsersIcon className="h-5 w-5 mr-3" />
            Users
          </a>
        </Link>

        <div className="px-4 py-2 mt-4 text-xs text-gray-500 uppercase tracking-wider">Management</div>
        
        <Link href="/quizzes/create">
          <a className={cn(
            "flex items-center px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white transition-colors rounded-md mb-1",
            isActive("/quizzes/create") ? "bg-gray-800 text-white" : ""
          )}>
            <PlusIcon className="h-5 w-5 mr-3" />
            Create Quiz
          </a>
        </Link>

        <Link href="/performance">
          <a className={cn(
            "flex items-center px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white transition-colors rounded-md mb-1",
            isActive("/performance") ? "bg-gray-800 text-white" : ""
          )}>
            <ActivityIcon className="h-5 w-5 mr-3" />
            Performance
          </a>
        </Link>

        <Link href="/settings">
          <a className={cn(
            "flex items-center px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white transition-colors rounded-md mb-1",
            isActive("/settings") ? "bg-gray-800 text-white" : ""
          )}>
            <SettingsIcon className="h-5 w-5 mr-3" />
            Settings
          </a>
        </Link>

        <div className="mt-auto px-4 py-4 absolute bottom-0 left-0 right-0 border-t border-gray-800">
          <div className="flex items-center">
            <UserAvatar 
              name="Alex Johnson" 
              src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" 
              size="sm" 
            />
            <div className="ml-3">
              <p className="text-sm font-medium text-white">Alex Johnson</p>
              <p className="text-xs text-gray-400">Administrator</p>
            </div>
          </div>
        </div>
      </nav>
    </aside>
  );
}
