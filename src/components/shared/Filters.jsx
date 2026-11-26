import { X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const FIELD_CONFIG = {
  practice: { label: "Practice", optionKey: "practices", valueKey: "id", labelKey: "name" },
  provider: { label: "Provider", optionKey: "providers", valueKey: "id", labelKey: "full_name" },
  payer: { label: "Payer", optionKey: "payers", valueKey: "name", labelKey: "name" },
  rep: { label: "Rep", optionKey: "reps", valueKey: null, labelKey: null },
  state: { label: "State", optionKey: "states", valueKey: null, labelKey: null },
  lineOfBusiness: { label: "Line of business", optionKey: "lines", valueKey: null, labelKey: null },
};

export default function Filters({ fields = [], value = {}, onChange, options = {}, className }) {
  const set = (key, next) => onChange({ ...value, [key]: next === "all" ? "" : next });
  const active = Object.values(value || {}).some(Boolean);

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className || ""}`}>
      {fields.map((field) => {
        if (field === "from" || field === "to") {
          return (
            <Input
              key={field}
              type="date"
              value={value[field] || ""}
              onChange={(event) => set(field, event.target.value)}
              className="h-9 w-[148px] text-xs"
              aria-label={field === "from" ? "From date" : "To date"}
            />
          );
        }
        const config = FIELD_CONFIG[field];
        if (!config) return null;
        const rawOptions = options[config.optionKey] || [];
        const items = rawOptions.map((option) =>
          typeof option === "string"
            ? { value: option, label: option }
            : {
                value: config.valueKey ? option[config.valueKey] : option.value,
                label: config.labelKey ? option[config.labelKey] : option.label,
              },
        );
        return (
          <Select key={field} value={value[field] || "all"} onValueChange={(next) => set(field, next)}>
            <SelectTrigger className="h-9 w-[152px] text-xs">
              <SelectValue placeholder={config.label} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All {config.label.toLowerCase()}</SelectItem>
              {items.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      })}
      {active ? (
        <Button variant="ghost" size="sm" className="h-9 text-xs text-muted-foreground" onClick={() => onChange({})}>
          <X className="mr-1 h-3.5 w-3.5" />
          Clear
        </Button>
      ) : null}
    </div>
  );
}