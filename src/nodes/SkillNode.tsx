import { useEffect, useRef, useState } from "react";
import { Handle, Position, useReactFlow, useViewport, type NodeProps } from "@xyflow/react";
import type { SkillNode as SkillNodeType } from "../model";
import { Icon } from "../components/Icon";
import { integrationTags } from "../integrations";
import { blockByKind } from "../blocks";
import { previewFromContent, titleFromContent } from "../titles";

export function SkillNode({ id, data, selected }: NodeProps<SkillNodeType>) {
  const block = blockByKind[data.kind];
  const [editing, setEditing] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const { setNodes, getNode, setCenter } = useReactFlow<SkillNodeType>();
  const { zoom } = useViewport();

  const startEditing = () => {
    if (zoom < 0.7) {
      const node = getNode(id);
      if (node) setCenter(node.position.x + 126, node.position.y + 75, { zoom: 0.9, duration: 220 });
    }
    setEditing(true);
  };

  useEffect(() => {
    if (editing) editor.current?.focus();
  }, [editing]);

  const updateContent = (content: string) => {
    setNodes((nodes) => nodes.map((node) => node.id === id
      ? { ...node, data: { ...node.data, content, title: titleFromContent(content, block.hint) } }
      : node));
  };

  return (
    <div className={`skill-node skill-node--${data.kind} ${selected ? "skill-node--selected" : ""} ${editing ? "skill-node--editing" : ""} ${zoom < 0.7 ? "skill-node--overview" : ""}`} onDoubleClick={startEditing}>
      <Handle type="target" position={Position.Left} />
      <div className="skill-node__eyebrow">
        <span className="skill-node__type" title={block.label} aria-label={block.label}><Icon name={block.icon} size={16} /></span>
        <span className="skill-node__order">{data.order + 1}</span>
        <button type="button" className="skill-node__edit nodrag" aria-label={`Edit ${data.title} on canvas`} title="Edit on canvas" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); startEditing(); }}><Icon name="edit" size={15} /></button>
      </div>
      {data.sourceSection && <div className="skill-node__section"><Icon name="folder_open" size={12} /> {data.sourceSection}</div>}
      <h3>{data.title || "Untitled step"}</h3>
      {data.resource && <div className="skill-node__resource"><Icon name="link" size={12} /> {data.resource}</div>}
      {editing ? <textarea ref={editor} className="skill-node__editor nodrag nowheel" aria-label={`${block.label} instructions`} rows={6} value={data.content} placeholder={block.placeholder} onChange={(event) => updateContent(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); setEditing(false); } }} onBlur={() => setEditing(false)} /> : <p>{previewFromContent(data.content, data.title, block.hint)}</p>}
      {integrationTags(data.content).length > 0 && (
        <div className="node-tags">
          {integrationTags(data.content).map((tag) => (
            <span key={tag.id} title={`${tag.label} integration hint`}>
              <Icon name={tag.icon} size={13} />
              {tag.label}
            </span>
          ))}
        </div>
      )}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
