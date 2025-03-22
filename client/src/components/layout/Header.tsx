import { BellIcon, SettingsIcon } from "lucide-react";

interface HeaderProps {
  title: string;
}

export default function Header({ title }: HeaderProps) {
  return (
    <header className="bg-white shadow-sm z-10 relative">
      <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
        <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
        <div className="flex items-center space-x-4">
          <button className="text-gray-500 hover:text-gray-700">
            <BellIcon className="h-6 w-6" />
          </button>
          <button className="text-gray-500 hover:text-gray-700">
            <SettingsIcon className="h-6 w-6" />
          </button>
        </div>
      </div>
    </header>
  );
}
