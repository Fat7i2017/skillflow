import { useEffect, useRef, useState } from "react";
import { blockGroups, blocks, type BlockKind } from "../blocks";
import { Icon } from "./Icon";

type Props = {
  x: number;
  y: number;
  onPick: (kind: BlockKind) => void;
  onClose: () => void;
};

export function BlockPicker({ x, y, onPick, onClose }: Props) {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => search.current?.focus(), []);
  const matches = blocks.filter((block) => `${block.label} ${block.hint}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="block-picker" style={{ left: x, top: y }} onClick={(event) => event.stopPropagation()}>
      <div className="block-picker__search"><Icon name="search" size={18} /><input ref={search} placeholder="Add a block..." aria-label="Search block types" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
        if (event.key === "Enter" && matches[0]) onPick(matches[0].kind);
      }} /></div>
      <div className="block-picker__list">
        {blockGroups.map((group) => {
          const items = matches.filter((block) => block.group === group);
          if (!items.length) return null;
          return <div key={group}><div className="block-picker__group">{group}</div>{items.map((block) => <button key={block.kind} onClick={() => onPick(block.kind)} title={block.hint}>
            <span className={`block-picker__icon block-picker__icon--${block.kind}`}><Icon name={block.icon} size={19} /></span>
            <span><strong>{block.label}</strong><small>{block.hint}</small></span>
          </button>)}</div>;
        })}
        {!matches.length && <div className="block-picker__empty">No matching blocks</div>}
      </div>
    </div>
  );
}
