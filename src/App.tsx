import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  ReactFlow,
  Background,
  MiniMap,
  addEdge,
  useEdgesState,
  useNodesState,
  MarkerType,
  type OnConnect,
  type OnConnectEnd,
  type ReactFlowInstance,
  type XYPosition,
} from "@xyflow/react";
import "@xyflow/react/xy-theme.css";
import {
  demoGraph,
  loadGraph,
  migrateSkillGraph,
  STORAGE_KEY,
  validateSkill,
  type SkillGraph,
  type SkillNode,
  type PackageFile,
} from "./model";
import {
  downloadText,
  exportSkillMarkdown,
  importSkillMarkdown,
} from "./markdown";
import { SkillNode as SkillNodeComponent } from "./nodes/SkillNode";
import { Icon } from "./components/Icon";
import { IntegrationTextarea } from "./components/IntegrationTextarea";
import { createId } from "./ids";
import { blocks, blockByKind, resourceLabel, type BlockKind } from "./blocks";
import { BlockPicker } from "./components/BlockPicker";
import { integrations } from "./integrations";
import { titleFromContent } from "./titles";
import { bytesToBase64, downloadPackage, packageEntries, readPackageFile, safeSkillName } from "./package";

const nodeTypes = { skill: SkillNodeComponent };
const isStaticSite = import.meta.env.MODE === "pages";
export default function App() {
  const [initial] = useState(loadGraph);
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [intro, setIntro] = useState(initial.intro);
  const [extraFrontmatter, setExtraFrontmatter] = useState(
    initial.extraFrontmatter,
  );
  const [files, setFiles] = useState<PackageFile[]>(initial.files ?? []);
  const [fileFolder, setFileFolder] = useState<"scripts" | "references" | "assets">("references");
  const [nodes, setNodes, onNodesChange] = useNodesState<SkillNode>(
    initial.nodes,
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(initial.edges);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [exportTarget, setExportTarget] = useState<"chatgpt" | "claude">("chatgpt");
  const [view, setView] = useState<"canvas" | "markdown">("canvas");
  const [panel, setPanel] = useState<"steps" | "inspector" | null>(null);
  const [quickAdd, setQuickAdd] = useState<{
    screen: XYPosition;
    flow: XYPosition;
    source?: string;
  } | null>(null);
  const [flowInstance, setFlowInstance] = useState<ReactFlowInstance<SkillNode> | null>(null);
  const initialViewportSet = useRef(false);
  const [canvasLocked, setCanvasLocked] = useState(false);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState(isStaticSite
    ? "Saved in this browser. Export the graph or ZIP to keep a copy."
    : "Your work is saved in this browser");
  const [storageMode, setStorageMode] = useState<
    "loading" | "shared" | "local"
  >(isStaticSite ? "local" : "loading");
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      return localStorage.getItem("skillflow.theme") === "light"
        ? "light"
        : "dark";
    } catch {
      return "dark";
    }
  });
  const fileInput = useRef<HTMLInputElement>(null);
  const attachmentInput = useRef<HTMLInputElement>(null);

  const graph: SkillGraph = useMemo(
    () => ({
      version: 2,
      name,
      description,
      intro,
      extraFrontmatter,
      nodes: nodes.map((node) => ({
        ...node,
        selected: false,
        dragging: false,
      })),
      edges,
      files,
    }),
    [name, description, intro, extraFrontmatter, nodes, edges, files],
  );
  const selected = nodes.find((node) => node.id === selectedId);
  const selectedEdge = edges.find((edge) => edge.id === selectedEdgeId);
  const filteredNodes = [...nodes]
    .sort((a, b) => a.data.order - b.data.order)
    .filter((node) =>
      `${node.data.title} ${node.data.content} ${node.data.resource ?? ""} ${blockByKind[node.data.kind].label}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(graph));
    } catch {
      setTimeout(
        () =>
          setNotice(
            "Browser storage is unavailable. Export your work to keep it.",
          ),
        0,
      );
    }
  }, [graph]);

  useEffect(() => {
    try {
      localStorage.setItem("skillflow.theme", theme);
    } catch {
      /* The theme still works for this session. */
    }
  }, [theme]);

  const replaceGraph = useCallback(
    (next: SkillGraph) => {
      initialViewportSet.current = false;
      setName(next.name);
      setDescription(next.description);
      setIntro(next.intro);
      setExtraFrontmatter(next.extraFrontmatter);
      setFiles(next.files ?? []);
      setNodes(next.nodes);
      setEdges(next.edges);
      setSelectedId(null);
      setSelectedEdgeId(null);
      setPanel(null);
      setQuickAdd(null);
      setView("canvas");
    },
    [setNodes, setEdges],
  );

  useEffect(() => {
    if (isStaticSite) return;
    let cancelled = false;
    fetch("/api/graph", { cache: "no-store" })
      .then(async (response) => {
        if (cancelled) return;
        if (response.ok) {
          const saved: unknown = await response.json();
          const migrated = migrateSkillGraph(saved);
          if (!migrated) throw new Error("Invalid shared graph");
          replaceGraph(migrated);
        } else if (response.status !== 404)
          throw new Error("Shared graph unavailable");
        setStorageMode("shared");
        setNotice("Shared project file is ready");
      })
      .catch(() => {
        if (cancelled) return;
        setStorageMode("local");
        setNotice("Server save unavailable; this browser keeps a local draft");
      });
    return () => {
      cancelled = true;
    };
  }, [replaceGraph]);

  useEffect(() => {
    if (initialViewportSet.current || !flowInstance || storageMode === "loading" || !nodes.length) return;
    const frame = requestAnimationFrame(() => {
      const area = document.querySelector(".canvas-area")?.getBoundingClientRect();
      if (!area) return;
      const first = [...nodes].sort((a, b) => a.data.order - b.data.order)[0];
      const zoom = area.width < 760 ? 0.84 : 1;
      flowInstance.setViewport({ x: 30 - first.position.x * zoom, y: 86 - first.position.y * zoom, zoom });
      initialViewportSet.current = true;
    });
    return () => cancelAnimationFrame(frame);
  }, [flowInstance, storageMode, nodes]);

  const fitCanvas = () => {
    if (!flowInstance || !nodes.length) return;
    const area = document.querySelector(".canvas-area")?.getBoundingClientRect();
    if (!area) return;
    const bounds = flowInstance.getNodesBounds(nodes);
    const left = 36;
    const right = 36;
    const top = 76;
    const bottom = 32;
    const width = Math.max(1, area.width - left - right);
    const height = Math.max(1, area.height - top - bottom);
    const zoom = Math.min(1, width / Math.max(bounds.width, 1), height / Math.max(bounds.height, 1));
    flowInstance.setViewport({
      x: left + (width - bounds.width * zoom) / 2 - bounds.x * zoom,
      y: top + (height - bounds.height * zoom) / 2 - bounds.y * zoom,
      zoom,
    }, { duration: 250 });
  };

  useEffect(() => {
    if (storageMode !== "shared") return;
    const timer = window.setTimeout(() => {
      const snapshot = JSON.stringify(graph);
      saveQueue.current = saveQueue.current
        .catch(() => undefined)
        .then(async () => {
          const response = await fetch("/api/graph", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: snapshot,
          });
          if (!response.ok) throw new Error("Project save failed");
          setNotice("Saved to the shared project file");
        })
        .catch(() =>
          setNotice("Project save failed; browser draft remains available"),
        );
    }, 400);
    return () => window.clearTimeout(timer);
  }, [graph, storageMode]);

  const onConnect: OnConnect = useCallback(
    (connection) => {
      if (connection.source === connection.target) return;
      setEdges((current) =>
        addEdge(
          {
            ...connection,
            type: "smoothstep",
            markerEnd: { type: MarkerType.ArrowClosed },
          },
          current,
        ),
      );
    },
    [setEdges],
  );

  const addStep = (
    position?: XYPosition,
    source?: string,
    kind: BlockKind = "instruction",
  ) => {
    const order =
      nodes.reduce((max, node) => Math.max(max, node.data.order), -1) + 1;
    const last = [...nodes].sort((a, b) => b.data.order - a.data.order)[0];
    const id = createId();
    setNodes((current) => [
      ...current,
      {
        id,
        type: "skill",
        position: position ?? (last
          ? { x: last.position.x + 330, y: last.position.y }
          : { x: 80, y: 100 }),
        data: { title: blockByKind[kind].hint, content: "", kind, order },
      },
    ]);
    const from = source ?? (position ? undefined : last?.id);
    if (from)
      setEdges((current) => [
        ...current,
        {
          id: createId(),
          source: from,
          target: id,
          type: "smoothstep",
          markerEnd: { type: MarkerType.ArrowClosed },
        },
      ]);
    setSelectedId(id);
    setSelectedEdgeId(null);
    setPanel("inspector");
    setQuickAdd(null);
    setView("canvas");
  };

  const openQuickAdd = (clientX: number, clientY: number, source?: string, flow?: XYPosition) => {
    if (!flowInstance) return;
    const area = document.querySelector(".canvas-area")?.getBoundingClientRect();
    if (!area) return;
    setQuickAdd({
      screen: {
        x: Math.max(12, Math.min(clientX - area.left, area.width - 304)),
        y: Math.max(12, Math.min(clientY - area.top, area.height - 390)),
      },
      flow: flow ?? flowInstance.screenToFlowPosition({ x: clientX, y: clientY }),
      source,
    });
  };

  const onConnectEnd: OnConnectEnd = (event, state) => {
    if (state.isValid !== null || !state.fromNode || !state.to) return;
    const point = "changedTouches" in event ? event.changedTouches[0] : event;
    openQuickAdd(point.clientX, point.clientY, state.fromNode.id, state.to);
  };

  const updateSelected = (patch: Partial<SkillNode["data"]>) => {
    if (!selectedId) return;
    setNodes((current) =>
      current.map((node) =>
        node.id === selectedId
          ? { ...node, data: { ...node.data, ...patch } }
          : node,
      ),
    );
  };

  const removeSelected = (preserveFlow = false) => {
    if (!selectedId) return;
    const incoming = edges.filter((edge) => edge.target === selectedId);
    const outgoing = edges.filter((edge) => edge.source === selectedId);
    const bridges = preserveFlow
      ? incoming.flatMap((before) => outgoing
          .filter((after) => before.source !== after.target)
          .map((after) => ({
            id: createId(),
            source: before.source,
            target: after.target,
            type: "smoothstep",
            markerEnd: { type: MarkerType.ArrowClosed },
          })))
      : [];
    setNodes((current) =>
      current
        .filter((node) => node.id !== selectedId)
        .sort((a, b) => a.data.order - b.data.order)
        .map((node, order) => ({ ...node, data: { ...node.data, order } })),
    );
    setEdges((current) => [
      ...current.filter(
        (edge) => edge.source !== selectedId && edge.target !== selectedId,
      ),
      ...bridges.filter((bridge) => !current.some((edge) => edge.source === bridge.source && edge.target === bridge.target)),
    ]);
    setSelectedId(null);
    setSelectedEdgeId(null);
    setPanel(null);
  };

  const removeSelectedEdge = () => {
    if (!selectedEdgeId) return;
    setEdges((current) => current.filter((edge) => edge.id !== selectedEdgeId));
    setSelectedEdgeId(null);
    setPanel(null);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input,textarea,select,[contenteditable=true]")) return;
      if (event.key === "Escape") {
        setQuickAdd(null);
        setPanel(null);
      }
      if ((event.key === "Delete" || event.key === "Backspace") && selectedId) {
        event.preventDefault();
        removeSelected(event.shiftKey);
      } else if ((event.key === "Delete" || event.key === "Backspace") && selectedEdgeId) {
        event.preventDefault();
        removeSelectedEdge();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  });

  const moveSelected = (direction: -1 | 1) => {
    if (!selected) return;
    const other = nodes.find(
      (node) => node.data.order === selected.data.order + direction,
    );
    if (!other) return;
    setNodes((current) =>
      current.map((node) => {
        if (node.id === selected.id)
          return { ...node, data: { ...node.data, order: other.data.order } };
        if (node.id === other.id)
          return {
            ...node,
            data: { ...node.data, order: selected.data.order },
          };
        return node;
      }),
    );
  };

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (
      !file ||
      !window.confirm(
        "Replace the current canvas with this file? Export a copy first if needed.",
      )
    )
      return;
    try {
      const contents = await file.text();
      let next: SkillGraph;
      if (file.name.toLowerCase().endsWith(".json")) {
        const parsed: unknown = JSON.parse(contents);
        const migrated = migrateSkillGraph(parsed);
        if (!migrated)
          throw new Error("This is not a Skillflow graph file.");
        next = migrated;
      } else next = importSkillMarkdown(contents);
      replaceGraph(next);
      setNotice(`Imported ${file.name}`);
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Could not import this file.",
      );
    }
  };

  const exportMarkdown = () => {
    const error = validateSkill(graph);
    if (error) {
      setNotice(error);
      return;
    }
    downloadText(
      "SKILL.md",
      exportSkillMarkdown(graph),
      "text/markdown;charset=utf-8",
    );
    setNotice(
      "Downloaded SKILL.md. Export the graph too to preserve arrows and positions.",
    );
  };
  const exportGraph = () => {
    downloadText(
      `${safeSkillName(name)}.skillflow.json`,
      JSON.stringify(graph, null, 2) + "\n",
      "application/json;charset=utf-8",
    );
    setNotice("Downloaded the graph with connections and node positions.");
  };
  const exportPackage = () => {
    try {
      downloadPackage(graph, exportTarget);
      setNotice("Downloaded the skill ZIP. Review its instructions before installing in your chosen assistant.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not build the skill package.");
    }
  };
  const savePackageOnMac = async () => {
    try {
      const entries = packageEntries(graph).map((entry) => ({ path: entry.path, base64: bytesToBase64(entry.bytes) }));
      const response = await fetch("/api/package", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: safeSkillName(name), entries }),
      });
      const result = await response.json() as { path?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "Could not save the package on this Mac.");
      setNotice(`Saved package on this Mac: ${result.path}`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save the package.");
    }
  };
  const attachFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = [...(event.target.files ?? [])];
    event.target.value = "";
    if (!selected.length) return;
    try {
      const additions = await Promise.all(selected.map((file) => readPackageFile(file, fileFolder)));
      const next = [...files.filter((file) => !additions.some((addition) => addition.path === file.path)), ...additions];
      if (next.reduce((size, file) => size + file.base64.length, 0) > 1_700_000)
        throw new Error("Package attachments exceed the 1.7 MB shared-save limit.");
      setFiles(next);
      setNotice(`Attached ${additions.length} file${additions.length === 1 ? "" : "s"} to the skill package.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not attach files.");
    }
  };
  const newSkill = () => {
    if (
      !window.confirm(
        "Start a new skill? Export the current canvas first if you want to keep it.",
      )
    )
      return;
    replaceGraph({
      ...demoGraph,
      name: "new-skill",
      description: "",
      intro: "",
      extraFrontmatter: "",
      files: [],
      nodes: [],
      edges: [],
    });
    setNotice("New skill started");
  };

  return (
    <div className={`app-shell theme-${theme}`}>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Icon name="hub" size={22} />
          </div>
          <span>Skillflow</span>
          <span className="header-divider" />
          <button className="skill-title-button" onClick={() => { setSelectedId(null); setPanel("inspector"); }} title="Edit skill settings">
            {name || "Untitled skill"} <Icon name="expand_more" size={17} />
          </button>
        </div>
        <div className="topbar-actions">
          <div className="view-switch" aria-label="Editor view">
            <button className={view === "canvas" ? "active" : ""} title="Canvas" aria-label="Canvas" onClick={() => setView("canvas")}><Icon name="account_tree" size={19} /></button>
            <button className={view === "markdown" ? "active" : ""} title="Markdown preview" aria-label="Markdown preview" onClick={() => { setView("markdown"); setPanel(null); }}><Icon name="description" size={19} /></button>
          </div>
          <button
            className="button theme-toggle"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <Icon name={theme === "dark" ? "light_mode" : "dark_mode"} />
          </button>
          <span className="save-state">
            <Icon name="save" size={16} />{" "}
            {storageMode === "shared"
              ? "Shared file"
              : storageMode === "loading"
                ? "Connecting"
                : "Browser draft"}
          </span>
          <input
            ref={fileInput}
            className="visually-hidden"
            type="file"
            accept=".md,.json,text/markdown,application/json"
            onChange={importFile}
          />
          <button
            className="button button-quiet icon-button"
            aria-label="Import a skill or graph"
            title="Import a skill or graph"
            onClick={() => fileInput.current?.click()}
          >
            <Icon name="upload_file" />
          </button>
          <button
            className="button button-quiet icon-button"
            aria-label="Export graph"
            title="Export graph"
            onClick={exportGraph}
          >
            <Icon name="account_tree" />
          </button>
          <button className="button button-primary" onClick={exportMarkdown}>
            <Icon name="download" size={18} /> SKILL.md
          </button>
          <select aria-label="Skill package format" value={exportTarget} onChange={(event) => setExportTarget(event.target.value as "chatgpt" | "claude")}>
            <option value="chatgpt">ChatGPT / Codex</option><option value="claude">Claude</option>
          </select>
          <button className="button package-button" title="Download skill package" aria-label="Download skill package" onClick={exportPackage}>
            <Icon name="folder_zip" size={18} /> Package
          </button>
        </div>
      </header>
      <div className="workspace">
        <nav className="tool-rail" aria-label="Workspace tools">
          <button className={panel === "steps" ? "active" : ""} title="Steps" aria-label="Steps" onClick={() => setPanel(panel === "steps" ? null : "steps")}><Icon name="list_alt" size={22} /></button>
          <button title="Add step" aria-label="Add step" onClick={() => addStep()}><Icon name="add_box" size={22} /></button>
          <button className={panel === "inspector" && !selected && !selectedEdge ? "active" : ""} title="Skill settings" aria-label="Skill settings" onClick={() => { setSelectedId(null); setSelectedEdgeId(null); setPanel(panel === "inspector" && !selected && !selectedEdge ? null : "inspector"); }}><Icon name="tune" size={22} /></button>
          <span className="rail-spacer" />
          <button title="Import skill or graph" aria-label="Import skill or graph" onClick={() => fileInput.current?.click()}><Icon name="upload_file" size={22} /></button>
          <button title="Export graph" aria-label="Export graph" onClick={exportGraph}><Icon name="account_tree" size={22} /></button>
          <button title="Download skill package" aria-label="Download skill package" onClick={exportPackage}><Icon name="folder_zip" size={22} /></button>
          <button title="New skill" aria-label="New skill" onClick={newSkill}><Icon name="note_add" size={22} /></button>
        </nav>
        {panel === "steps" && (
          <aside className="steps-drawer">
            <div className="drawer-heading"><strong>Steps</strong><button title="Close steps" aria-label="Close steps" onClick={() => setPanel(null)}><Icon name="close" size={18} /></button></div>
            <input className="search" placeholder="Search steps" value={query} onChange={(event) => setQuery(event.target.value)} />
            <div className="step-list">
              {filteredNodes.map((node) => (
                <button key={node.id} className={`step-list-item ${selectedId === node.id ? "selected" : ""}`} onClick={() => { setSelectedId(node.id); setView("canvas"); setPanel("inspector"); }}>
                  <span className="step-list-item__number">{node.data.order + 1}</span><span>{node.data.title}</span>
                </button>
              ))}
              {filteredNodes.length === 0 && <p className="empty-list">No steps found</p>}
            </div>
          </aside>
        )}
        <main className="main-panel">
          <div className="canvas-area" onDoubleClickCapture={(event) => {
            if (view === "canvas" && (event.target as HTMLElement).closest(".react-flow__pane")) {
              event.preventDefault();
              openQuickAdd(event.clientX, event.clientY);
            }
          }}>
            {view === "canvas" ? (
              <>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onConnectEnd={onConnectEnd}
                onInit={setFlowInstance}
                onNodeClick={(_, node) => { setSelectedId(node.id); setSelectedEdgeId(null); setPanel("inspector"); setQuickAdd(null); }}
                onNodeDoubleClick={() => { setPanel(null); setQuickAdd(null); }}
                onEdgeClick={(_, edge) => { setSelectedEdgeId(edge.id); setSelectedId(null); setPanel("inspector"); setQuickAdd(null); }}
                onPaneClick={() => { setSelectedId(null); setSelectedEdgeId(null); setQuickAdd(null); if (panel === "inspector") setPanel(null); }}
                onPaneContextMenu={(event) => { event.preventDefault(); openQuickAdd(event.clientX, event.clientY); }}
                deleteKeyCode={null}
                nodesDraggable={!canvasLocked}
                nodesConnectable={!canvasLocked}
                elementsSelectable={!canvasLocked}
                panOnDrag={!canvasLocked}
                panOnScroll={!canvasLocked}
                zoomOnScroll={false}
                zoomOnDoubleClick={false}
                zoomOnPinch={!canvasLocked}
                selectionKeyCode="Shift"
                minZoom={0.2}
                defaultEdgeOptions={{
                  type: "smoothstep",
                  markerEnd: { type: MarkerType.ArrowClosed },
                }}
              >
                <Background
                  color={theme === "dark" ? "#3b3a4a" : "#dedfe5"}
                  gap={24}
                  size={1}
                />
                <MiniMap
                  pannable
                  zoomable
                  style={{ width: 150, height: 105 }}
                />
              </ReactFlow>
              <div className="canvas-controls" aria-label="Canvas controls">
                <button title="Zoom in" aria-label="Zoom in" onClick={() => flowInstance?.zoomIn({ duration: 180 })}><Icon name="add" size={20} /></button>
                <button title="Zoom out" aria-label="Zoom out" onClick={() => flowInstance?.zoomOut({ duration: 180 })}><Icon name="remove" size={20} /></button>
                <button title="Fit canvas" aria-label="Fit canvas" onClick={fitCanvas}><Icon name="fit_screen" size={18} /></button>
                <button title={canvasLocked ? "Unlock canvas" : "Lock canvas"} aria-label={canvasLocked ? "Unlock canvas" : "Lock canvas"} onClick={() => setCanvasLocked((locked) => !locked)}><Icon name={canvasLocked ? "lock" : "lock_open"} size={18} /></button>
              </div>
              <div className="canvas-floating-toolbar">
                <span className="canvas-label"><Icon name="account_tree" size={17} /> Canvas</span>
                <span className="toolbar-divider" />
                <button onClick={() => addStep()} title="Add connected step" aria-label="Add connected step"><Icon name="add" size={19} /><span>Step</span></button>
                <button onClick={fitCanvas} title="Fit canvas" aria-label="Fit canvas"><Icon name="fit_screen" size={19} /></button>
                <span className="canvas-count">{nodes.length} nodes</span>
              </div>
              <div className="canvas-help">Double-click to add · Drag from a handle to connect · Scroll to pan · Pinch to zoom</div>
              {quickAdd && <BlockPicker x={quickAdd.screen.x} y={quickAdd.screen.y} onPick={(kind) => addStep(quickAdd.flow, quickAdd.source, kind)} onClose={() => setQuickAdd(null)} />}
              </>
            ) : (
              <div className="markdown-wrap">
                <div className="markdown-label">
                  <Icon name="description" size={17} /> SKILL.md preview
                </div>
                <pre>{exportSkillMarkdown(graph)}</pre>
              </div>
            )}
          </div>
          <div className="statusbar">
            <span title={notice}>
              <Icon name="check_circle" size={15} />
              {notice}
            </span>
            <span title="Arrows and positions are stored in the graph file">
              <Icon name="info" size={16} />
            </span>
          </div>
        </main>
        {panel === "inspector" && <aside className="inspector">
          <div className="inspector-header">
            <button className="inspector-close" title="Close inspector" aria-label="Close inspector" onClick={() => setPanel(null)}><Icon name="close" size={19} /></button>
            <div className="eyebrow">{selected ? blockByKind[selected.data.kind].label.toUpperCase() : "INSPECTOR"}</div>
            <h2>
              <Icon name={selected ? blockByKind[selected.data.kind].icon : selectedEdge ? "arrow_forward" : "tune"} size={20} />{" "}
              {selected ? selected.data.title : selectedEdge ? "Connection" : "Skill"}
            </h2>
          </div>
          {selected ? (
            <div className="inspector-body">
              {selected.data.sourceSection && <div className="inspector-hint"><Icon name="folder_open" size={17} /> {selected.data.sourceSection}</div>}
              {!selected.data.sourceSection && <label>
                BLOCK TYPE
                <select
                  value={selected.data.kind}
                  onChange={(event) =>
                    updateSelected({
                      kind: event.target.value as BlockKind,
                      resource: undefined,
                      sourceHeading: undefined,
                    })
                  }
                >
                  {blocks.map((block) => <option key={block.kind} value={block.kind}>{block.label}</option>)}
                </select>
              </label>}
              {resourceLabel(selected.data.kind) && <label>
                {resourceLabel(selected.data.kind)}
                <input
                  list={selected.data.kind === "app" ? "skillflow-apps" : undefined}
                  value={selected.data.resource ?? ""}
                  onChange={(event) => updateSelected({ resource: event.target.value })}
                  placeholder={selected.data.kind === "app" ? "figma" : selected.data.kind === "script" ? "scripts/run.py" : "another-skill"}
                />
                {selected.data.kind === "app" && <datalist id="skillflow-apps">{integrations.map((app) => <option key={app.id} value={app.id}>{app.label}</option>)}</datalist>}
              </label>}
              <label>
                {selected.data.kind === "decision" ? "CONDITION" : selected.data.kind === "reference" ? "REFERENCE NOTES" : "INSTRUCTIONS"}
                <IntegrationTextarea
                  rows={12}
                  value={selected.data.content}
                  onChange={(value) => updateSelected({ content: value, title: titleFromContent(value, blockByKind[selected.data.kind].hint) })}
                  placeholder={blockByKind[selected.data.kind].placeholder}
                />
              </label>
              <div className="field-hint">
                <Icon name="alternate_email" size={15} /> Type / for
                integrations
              </div>
              <div className="inspector-hint">
                <Icon name="info" size={17} /> {selected.data.kind === "decision" ? "Connect two or more paths, then click each arrow to label its condition." : blockByKind[selected.data.kind].hint}
              </div>
              <div className="order-actions">
                <button
                  onClick={() => moveSelected(-1)}
                  disabled={selected.data.order === 0}
                  aria-label="Move step earlier"
                  title="Move step earlier"
                >
                  <Icon name="arrow_upward" size={17} />
                </button>
                <button
                  onClick={() => moveSelected(1)}
                  disabled={selected.data.order === nodes.length - 1}
                  aria-label="Move step later"
                  title="Move step later"
                >
                  <Icon name="arrow_downward" size={17} />
                </button>
              </div>
              <button className="delete-button" onClick={() => removeSelected(true)}>
                <Icon name="link" size={17} /> Delete and reconnect
              </button>
              <button className="delete-button delete-button-plain" onClick={() => removeSelected()}>
                <Icon name="delete" size={17} /> Delete
              </button>
            </div>
          ) : selectedEdge ? (
            <div className="inspector-body">
              <div className="inspector-hint"><Icon name="arrow_forward" size={17} /> {nodes.find((node) => node.id === selectedEdge.source)?.data.title ?? "Source"} → {nodes.find((node) => node.id === selectedEdge.target)?.data.title ?? "Target"}</div>
              <label className="edge-label-field">
                CONNECTION LABEL
                <input value={typeof selectedEdge.label === "string" ? selectedEdge.label : ""} onChange={(event) => setEdges((current) => current.map((edge) => edge.id === selectedEdge.id ? { ...edge, label: event.target.value } : edge))} placeholder="e.g. yes, no, approved" />
              </label>
              <div className="field-hint"><Icon name="alt_route" size={15} /> Label decision branches so the path is clear.</div>
              <button className="delete-button" onClick={removeSelectedEdge}><Icon name="delete" size={17} /> Delete connection</button>
            </div>
          ) : (
            <div className="inspector-body">
              <label>
                SKILL NAME
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="my-skill"
                />
              </label>
              <label>
                DESCRIPTION
                <textarea
                  rows={5}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="What does this skill do, and when should it be used?"
                />
              </label>
              <label>
                OPENING INSTRUCTIONS
                <IntegrationTextarea
                  rows={9}
                  value={intro}
                  onChange={setIntro}
                  placeholder="Opening instructions. Type / to tag an app."
                />
              </label>
              <div className="inspector-hint">
                <Icon name="info" size={17} /> Description controls when the
                skill is used. Keep the graph file for editable arrows.
              </div>
              <div className="package-section">
                <div className="package-section__title"><Icon name="folder_zip" size={18} /> PACKAGE FILES</div>
                <p>Attach scripts, references, or assets for the skill ZIP. {storageMode === "shared" ? "Files also save to the owner Mac with the graph." : "This browser keeps the draft; download the graph or ZIP to keep a separate copy."}</p>
                <div className="package-attach">
                  <select value={fileFolder} onChange={(event) => setFileFolder(event.target.value as typeof fileFolder)} aria-label="Attachment folder">
                    <option value="references">References</option><option value="scripts">Scripts</option><option value="assets">Assets</option>
                  </select>
                  <input ref={attachmentInput} type="file" multiple className="visually-hidden" onChange={attachFiles} />
                  <button title="Attach files" aria-label="Attach files" onClick={() => attachmentInput.current?.click()}><Icon name="attach_file" size={18} /></button>
                </div>
                <div className="package-file-list">{files.map((file) => <div key={file.path}><Icon name="draft" size={15} /><span title={file.path}>{file.path}</span><button title={`Remove ${file.path}`} aria-label={`Remove ${file.path}`} onClick={() => setFiles((current) => current.filter((item) => item.path !== file.path))}><Icon name="close" size={16} /></button></div>)}</div>
                <div className="package-actions">
                  <button onClick={exportPackage}><Icon name="download" size={17} /> Download ZIP</button>
                  {storageMode === "shared" && <button onClick={savePackageOnMac}><Icon name="save" size={17} /> Save on this Mac</button>}
                </div>
              </div>
            </div>
          )}
        </aside>}
      </div>
    </div>
  );
}
