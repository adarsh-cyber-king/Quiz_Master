import { ReactNode } from "react";
import { 
  ChevronUpIcon, 
  ChevronDownIcon 
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  change?: number;
  changeType?: "increase" | "decrease";
  color?: "primary" | "secondary" | "accent" | "info" | "danger" | "success";
}

export default function StatCard({
  title,
  value,
  icon,
  change,
  changeType = "increase",
  color = "primary"
}: StatCardProps) {
  const colorClasses = {
    primary: {
      bg: "bg-primary/10",
      text: "text-primary"
    },
    secondary: {
      bg: "bg-secondary/10",
      text: "text-secondary"
    },
    accent: {
      bg: "bg-accent/10",
      text: "text-accent"
    },
    info: {
      bg: "bg-info/10",
      text: "text-info"
    },
    danger: {
      bg: "bg-danger/10",
      text: "text-danger"
    },
    success: {
      bg: "bg-success/10",
      text: "text-success"
    }
  };

  const changeColor = changeType === "increase" ? "text-green-600" : "text-red-600";
  const ChangeIcon = changeType === "increase" ? ChevronUpIcon : ChevronDownIcon;

  return (
    <div className="bg-white overflow-hidden shadow-sm rounded-lg">
      <div className="p-5">
        <div className="flex items-center">
          <div className={cn("flex-shrink-0 rounded-md p-3", colorClasses[color].bg)}>
            <div className={cn("h-6 w-6", colorClasses[color].text)}>
              {icon}
            </div>
          </div>
          <div className="ml-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">{title}</dt>
              <dd className="flex items-baseline">
                <div className="text-2xl font-semibold text-gray-900">{value}</div>
                {change && (
                  <div className={cn("ml-2 flex items-baseline text-sm font-semibold", changeColor)}>
                    <ChangeIcon className="self-center flex-shrink-0 h-5 w-5" />
                    <span className="sr-only">{changeType === "increase" ? "Increased" : "Decreased"} by</span>
                    {change}%
                  </div>
                )}
              </dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
