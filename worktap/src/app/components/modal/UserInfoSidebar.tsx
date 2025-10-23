"use client";

import { useEffect, useRef, useState } from "react";
import {
  IoCall,
  IoClose,
  IoEllipsisVertical,
  IoGift,
  IoImage,
  IoLink,
  IoLockClosed,
  IoNotifications,
  IoSearch,
  IoTime,
  IoVideocam,
  IoWarning
} from "react-icons/io5";

interface User {
  name: string;
  avatar?: string;
  role?: string;
  lastSeen?: string;
  phone?: string;
  username?: string;
  bio?: string;
}

interface UserInfoSidebarProps {
  user: User;
  onClose: () => void;
  onMessageClick?: () => void;
  onCallClick?: () => void;
  onVideoCallClick?: () => void;
}

// ====== Local UI Components ======
function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-[#2a3b52] bg-[#1f2c3d] ${className || ""}`}>
      {children}
    </div>
  );
}

function CardContent({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={`p-4 ${className || ""}`}>{children}</div>;
}

function Button({
  children,
  variant = "primary",
  size = "default",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger";
  size?: "default" | "sm";
}) {
  const baseStyles = "rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2";

  const variantStyles = {
    primary: "bg-[#7266d0] hover:bg-[#5a4fbf] text-white",
    secondary: "bg-[#2a3b52] hover:bg-[#3a4b62] text-white border border-[#3a4b62]",
    danger: "bg-red-600 hover:bg-red-700 text-white"
  };

  const sizeStyles = {
    default: "px-4 py-3 text-sm",
    sm: "px-3 py-2 text-xs"
  };

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className || ""}`}
      {...props}
    >
      {children}
    </button>
  );
}

function Switch({ checked, onCheckedChange }: { checked: boolean; onCheckedChange: (val: boolean) => void }) {
  return (
    <button
      onClick={() => onCheckedChange(!checked)}
      aria-label={checked ? "Disable notifications" : "Enable notifications"} // <-- Qo‘shildi
      className={`w-12 h-6 flex items-center rounded-full p-1 transition-all duration-200 ${checked ? "bg-green-500" : "bg-gray-600"}`}
    >
      <div
        className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-all duration-200 ${checked ? "translate-x-6" : "translate-x-0"}`}
      />
    </button>
  );
}


function Separator() {
  return <hr className="border-[#2a3b52] my-3" />;
}

function MenuItem({
  icon,
  title,
  subtitle,
  onClick,
  danger = false
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all duration-200 hover:bg-[#2a3b52] ${danger ? "text-red-400 hover:text-red-300" : "text-white"
        }`}
    >
      <div className={`p-2 rounded-lg ${danger ? "bg-red-500/20" : "bg-[#2a3b52]"}`}>
        {icon}
      </div>
      <div className="flex-1">
        <div className="text-sm font-medium">{title}</div>
        {subtitle && <div className="text-xs text-gray-400">{subtitle}</div>}
      </div>
    </div>
  );
}

// ====== Main Sidebar ======
export default function UserInfoSidebar({
  user,
  onClose,
  onMessageClick,
  onCallClick,
  onVideoCallClick
}: UserInfoSidebarProps) {
  const [notifications, setNotifications] = useState(true);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

  const defaultUser = {
    name: user.name,
    avatar: user.avatar,
    role: user.role || "FullStack Developer",
    lastSeen: user.lastSeen || "last seen recently",
    phone: user.phone || "+998 90 123 45 67",
    username: user.username || "@khakimov_M717",
    bio: user.bio || "Node.js + React.js | Building amazing web applications"
  };

  const stats = [
    { icon: <IoImage className="text-blue-400" />, value: "8", label: "Media files" },
    { icon: <IoLink className="text-green-400" />, value: "12", label: "Shared links" },
    { icon: <IoGift className="text-purple-400" />, value: "3", label: "Gifts" },
    { icon: <IoTime className="text-yellow-400" />, value: "24", label: "Common groups" }
  ];

  // Tashqi area bosilganda modalni yopish
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
        onClose();
      }
    }

    // Escape tugmasi bilan modalni yopish
    function handleEscapeKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscapeKey);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [onClose]);

  // Telefon qilish funksiyasi
  const handleCall = () => {
    if (onCallClick) {
      onCallClick();
    } else {
      // Default telefon qilish logikasi
      window.open(`tel:${defaultUser.phone}`, '_self');
    }
  };

  // Video call funksiyasi
  const handleVideoCall = () => {
    if (onVideoCallClick) {
      onVideoCallClick();
    } else {
      // Default video call logikasi
      alert(`Starting video call with ${defaultUser.name}`);
    }
  };

  // Height toggle funksiyasi
  const toggleHeight = () => {
    setIsCollapsed(!isCollapsed);
  };

  return (
    <>
      {/* Overlay */}
      {/* <div className="fixed inset-0 bg-black bg-opacity-50 z-[9999]" /> */}

      {/* Sidebar */}
      <aside
        ref={sidebarRef}
        className={`w-80 bg-[#1a2436] absolute  top-0 right-0 z-[9999] text-white flex flex-col overflow-hidden transition-all duration-300 ${isCollapsed ? 'h-1/2' : 'h-screen'
          }`}
      >
        {/* Header */}
        <div className="p-4 bg-[#1f2c3d] border-b border-[#2a3b52]">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#7266d0] to-[#5a4fbf] flex items-center justify-center">
                {defaultUser.avatar ? (
                  <img
                    src={defaultUser.avatar}
                    alt={defaultUser.name}
                    className="w-14 h-14 rounded-full object-cover"
                  />
                ) : (
                  <span className="text-lg font-bold text-white">
                    {defaultUser.name[0]}
                  </span>
                )}
              </div>
              {/* Online status indicator */}
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#1a2436]" />
            </div>

            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-semibold truncate">{defaultUser.name}</h2>
              <p className="text-sm text-gray-400 truncate">{defaultUser.lastSeen}</p>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleCall}
                className="p-2 text-gray-400 hover:text-white transition-colors"
                title="Voice call"
                aria-label="Voice call"
              >
                <IoCall size={18} />
              </button>

              <button
                onClick={handleVideoCall}
                className="p-2 text-gray-400 hover:text-white transition-colors"
                title="Video call"
                aria-label="Video call"
              >
                <IoVideocam size={18} />
              </button>

              {/* Height toggle button */}
              <button
                onClick={toggleHeight}
                className="p-2 text-gray-400 hover:text-white transition-colors"
                title={isCollapsed ? "Expand" : "Collapse"}
              >
                <svg
                  className={`w-4 h-4 transform transition-transform ${isCollapsed ? 'rotate-180' : ''
                    }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              <button
                onClick={() => setShowMoreMenu(!showMoreMenu)}
                className="p-2 text-gray-400 hover:text-white transition-colors relative"
                title="More options"
                aria-label="More options"
              >
                <IoEllipsisVertical size={18} />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-white transition-colors"
                title="Close"
                aria-label="Close"
              >
                <IoClose size={20} />
              </button>
            </div>
          </div>
        </div>

        {/* Content - Scrollable area */}
        <div className={`flex-1 overflow-y-auto p-4 space-y-4 transition-all duration-300 ${isCollapsed ? 'max-h-[calc(50vh-80px)]' : ''
          }`}>
          {/* Bio Section */}
          <Card>
            <CardContent className="p-4">
              <div className="space-y-3">
                <div>
                  <h3 className="font-semibold text-sm mb-1">Bio</h3>
                  <p className="text-sm text-gray-300">{defaultUser.bio}</p>
                </div>
                <div>
                  <p className="text-blue-400 text-sm font-medium">{defaultUser.username}</p>
                  <p className="text-gray-400 text-xs mt-1">{defaultUser.phone}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notifications */}
          <div className="flex items-center justify-between p-3 bg-[#1f2c3d] rounded-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#2a3b52] rounded-lg">
                <IoNotifications className="text-blue-400" size={18} />
              </div>
              <div>
                <span className="text-sm font-medium">Notifications</span>
                <p className="text-xs text-gray-400">Enable message notifications</p>
              </div>
            </div>
            <Switch checked={notifications} onCheckedChange={setNotifications} />
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3">
            {stats.map((stat, index) => (
              <Card key={index}>
                <CardContent className="p-3 text-center">
                  <div className="flex justify-center mb-2">
                    {stat.icon}
                  </div>
                  <p className="font-bold text-lg">{stat.value}</p>
                  <p className="text-xs text-gray-400">{stat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <Separator />

          {/* Privacy Settings */}
          <div className="space-y-2">
            <MenuItem
              icon={<IoSearch size={18} />}
              title="Search in conversation"
              subtitle="Search messages and media"
            />
            <MenuItem
              icon={<IoNotifications size={18} />}
              title="Notification settings"
              subtitle="Customize notifications"
            />
            <MenuItem
              icon={<IoLockClosed size={18} />}
              title="Privacy settings"
              subtitle="Block user, delete chat"
            />
          </div>

          <Separator />

          {/* Danger Zone */}
          <div className="space-y-2">
            <MenuItem
              icon={<IoWarning size={18} />}
              title="Report user"
              subtitle="Report inappropriate behavior"
              danger
            />
            <MenuItem
              icon={<IoWarning size={18} />}
              title="Block user"
              subtitle="User won't be able to contact you"
              danger
            />
            <MenuItem
              icon={<IoWarning size={18} />}
              title="Delete chat"
              subtitle="Clear entire conversation history"
              danger
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[#2a3b52] bg-[#1f2c3d]">
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={onMessageClick}
            >
              <IoSearch size={16} />
              Search
            </Button>
            <Button
              variant="danger"
              size="sm"
            >
              <IoWarning size={16} />
              Block
            </Button>
          </div>
        </div>

        {/* More Options Menu */}
        {showMoreMenu && (
          <div className="absolute top-16 right-4 bg-[#1f2c3d] border border-[#2a3b52] rounded-lg shadow-2xl z-10 min-w-48">
            <div className="p-2">
              <button className="w-full text-left px-3 py-2 text-sm hover:bg-[#2a3b52] rounded-lg transition-colors">
                Share contact
              </button>
              <button className="w-full text-left px-3 py-2 text-sm hover:bg-[#2a3b52] rounded-lg transition-colors">
                Export chat
              </button>
              <button className="w-full text-left px-3 py-2 text-sm hover:bg-[#2a3b52] rounded-lg transition-colors">
                Select messages
              </button>
              <hr className="border-[#2a3b52] my-1" />
              <button className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-red-500/20 rounded-lg transition-colors">
                Delete chat
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}