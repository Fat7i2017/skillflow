import { useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { Icon } from "./Icon";
import { integrations, type Integration } from "../integrations";

type Props = {
  value: string;
  onChange: (value: string) => void;
  rows: number;
  placeholder: string;
};

type Trigger = { start: number; end: number; query: string };

function findTrigger(text: string, caret: number): Trigger | null {
  const before = text.slice(0, caret);
  const match = before.match(/(?:^|\s)\/([a-z-]*)$/i);
  if (!match) return null;
  return {
    start: caret - match[1].length - 1,
    end: caret,
    query: match[1].toLowerCase(),
  };
}

export function IntegrationTextarea({
  value,
  onChange,
  rows,
  placeholder,
}: Props) {
  const input = useRef<HTMLTextAreaElement>(null);
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const [active, setActive] = useState(0);
  const matches = trigger
    ? integrations
        .filter((item) =>
          `${item.id} ${item.label}`.toLowerCase().includes(trigger.query),
        )
        .slice(0, 6)
    : [];

  const update = (event: ChangeEvent<HTMLTextAreaElement>) => {
    onChange(event.target.value);
    setTrigger(findTrigger(event.target.value, event.target.selectionStart));
    setActive(0);
  };

  const select = (integration: Integration) => {
    if (!trigger) return;
    const token = `[[app:${integration.id}]]`;
    onChange(value.slice(0, trigger.start) + token + value.slice(trigger.end));
    setTrigger(null);
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(
        trigger.start + token.length,
        trigger.start + token.length,
      );
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!trigger) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setTrigger(null);
    }
    if (event.key === "ArrowDown" && matches.length) {
      event.preventDefault();
      setActive((index) => (index + 1) % matches.length);
    }
    if (event.key === "ArrowUp" && matches.length) {
      event.preventDefault();
      setActive((index) => (index - 1 + matches.length) % matches.length);
    }
    if (event.key === "Enter" && matches.length) {
      event.preventDefault();
      select(matches[active]);
    }
  };

  return (
    <div className="integration-editor">
      <textarea
        ref={input}
        rows={rows}
        value={value}
        onChange={update}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
      />
      {trigger && matches.length > 0 && (
        <div
          className="integration-menu"
          role="listbox"
          aria-label="Integrations"
        >
          {matches.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={index === active}
              className={index === active ? "active" : ""}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(item)}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              <small>/{item.id}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
