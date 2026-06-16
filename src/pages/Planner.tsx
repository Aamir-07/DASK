import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, ChevronLeft, ChevronRight, Trash2, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StudyTask, Priority } from "@/mock/data";
import { useDataStore } from "@/store/data";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";

const priorityColor = (p: Priority) =>
  p === "high" ? "bg-danger/10 text-danger" : p === "medium" ? "bg-warning/10 text-warning" : "bg-success/10 text-success";

const SortableTask = ({ task, onToggle, onDelete }: { task: StudyTask; onToggle: () => void; onDelete: () => void }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const subjects = useDataStore(s => s.subjects);
  const sub = subjects.find(s => s.id === task.subjectId) ?? subjects[0];
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }}
      className="bg-card border border-border rounded-xl p-3 flex items-center gap-3 group"
    >
      <button {...attributes} {...listeners} className="text-muted-foreground hover:text-foreground cursor-grab">
        <GripVertical className="h-4 w-4" />
      </button>
      <Checkbox checked={task.done} onCheckedChange={onToggle} />
      <div className="h-8 w-1 rounded-full shrink-0" style={{ background: sub.color }} />
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium truncate ${task.done ? "line-through text-muted-foreground" : ""}`}>{task.title}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-muted-foreground">{String(task.startHour).padStart(2, "0")}:00 · {task.duration}m</span>
          <Badge variant="secondary" className={`${priorityColor(task.priority)} text-[10px] uppercase font-mono`}>
            {task.priority}
          </Badge>
        </div>
      </div>
      <button onClick={onDelete} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-danger transition-opacity">
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
};

const Planner = () => {
  const [view, setView] = useState<"week" | "month">("week");
  const { tasks, subjects, addTask: storeAddTask, updateTask, deleteTask, reorderTasks } = useDataStore();
  const [selected, setSelected] = useState<string>(new Date().toISOString().slice(0, 10));
  const [baseDate, setBaseDate] = useState(new Date());
  const [filter, setFilter] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ subjectId: "math", title: "", date: selected, startHour: 9, duration: 60, priority: "medium" as Priority, notes: "" });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const weekStart = useMemo(() => {
    const d = new Date(baseDate);
    const day = d.getDay();
    d.setDate(d.getDate() - ((day + 6) % 7));
    return d;
  }, [baseDate]);

  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(weekStart);
        d.setDate(d.getDate() + i);
        return d;
      }),
    [weekStart]
  );

  const monthDays = useMemo(() => {
    const d = new Date(baseDate);
    const first = new Date(d.getFullYear(), d.getMonth(), 1);
    const startDay = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return Array.from({ length: 42 }, (_, i) => {
      const dayNum = i - startDay + 1;
      if (dayNum < 1 || dayNum > daysInMonth) return null;
      const date = new Date(d.getFullYear(), d.getMonth(), dayNum);
      return date;
    });
  }, [baseDate]);

  const isoOf = (d: Date) => d.toISOString().slice(0, 10);

  const dayTasks = (date: string) =>
    tasks
      .filter((t) => t.date === date)
      .filter((t) => filter === "all" || t.subjectId === filter);

  const selectedTasks = dayTasks(selected);

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const list = selectedTasks;
    const oldIdx = list.findIndex((t) => t.id === active.id);
    const newIdx = list.findIndex((t) => t.id === over.id);
    const reordered = arrayMove(list, oldIdx, newIdx);
    const otherTasks = tasks.filter((t) => !list.includes(t));
    reorderTasks([...otherTasks, ...reordered]);
  };

  const addTask = () => {
    if (!draft.title) return toast.error("Add a title");
    const t: StudyTask = { ...draft, id: `t${Date.now()}`, done: false };
    storeAddTask(t);
    setOpen(false);
    toast.success("Session created");
  };

  const prevDate = () => {
    const d = new Date(baseDate);
    if (view === "week") d.setDate(d.getDate() - 7);
    else d.setMonth(d.getMonth() - 1);
    setBaseDate(d);
  };
  
  const nextDate = () => {
    const d = new Date(baseDate);
    if (view === "week") d.setDate(d.getDate() + 7);
    else d.setMonth(d.getMonth() + 1);
    setBaseDate(d);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Study Planner</h1>
          <p className="text-muted-foreground text-sm mt-1">Plan and organise your study sessions.</p>
        </div>
        <div className="flex items-center gap-2">
          <Tabs value={view} onValueChange={(v) => setView(v as any)}>
            <TabsList>
              <TabsTrigger value="week">Week</TabsTrigger>
              <TabsTrigger value="month">Month</TabsTrigger>
            </TabsList>
          </Tabs>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button className="bg-gradient-brand"><Plus className="h-4 w-4 mr-1" /> New Session</Button>
            </SheetTrigger>
            <SheetContent className="overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Create Study Session</SheetTitle>
                <SheetDescription>Add a new study block to your planner.</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 mt-6">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Calculus practice" />
                </div>
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Select value={draft.subjectId} onValueChange={(v) => setDraft({ ...draft, subjectId: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {subjects.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          <span className="inline-flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                            {s.name}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Date</Label>
                    <Input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Start Hour</Label>
                    <Input type="number" min={0} max={23} value={draft.startHour} onChange={(e) => setDraft({ ...draft, startHour: +e.target.value })} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Duration: {draft.duration} min</Label>
                  <Slider value={[draft.duration]} min={30} max={240} step={15} onValueChange={(v) => setDraft({ ...draft, duration: v[0] })} />
                </div>
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Tabs value={draft.priority} onValueChange={(v) => setDraft({ ...draft, priority: v as Priority })}>
                    <TabsList className="grid grid-cols-3 w-full">
                      <TabsTrigger value="low">Low</TabsTrigger>
                      <TabsTrigger value="medium">Medium</TabsTrigger>
                      <TabsTrigger value="high">High</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} rows={3} />
                </div>
                <Button onClick={addTask} className="w-full bg-gradient-brand">Create Session</Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={() => setFilter("all")}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${filter === "all" ? "bg-foreground text-background border-transparent" : "border-border hover:border-primary"}`}
        >
          All
        </button>
        {subjects.map((s) => (
          <button
            key={s.id}
            onClick={() => setFilter(s.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${filter === s.id ? "border-transparent text-white" : "border-border hover:border-primary"}`}
            style={filter === s.id ? { background: s.color } : {}}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold">
              {view === "week"
                ? `${weekStart.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${days[6].toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
                : baseDate.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
            </h3>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" onClick={prevDate}><ChevronLeft className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" onClick={nextDate}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>

          {view === "week" ? (
            <div className="grid grid-cols-7 gap-2">
              {days.map((d) => {
                const iso = isoOf(d);
                const dts = dayTasks(iso);
                const isToday = iso === new Date().toISOString().slice(0, 10);
                const isSel = iso === selected;
                return (
                  <button
                    key={iso}
                    onClick={() => setSelected(iso)}
                    className={`text-left p-2 rounded-xl border transition-all min-h-[140px] ${
                      isSel ? "border-primary bg-gradient-soft" : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground font-medium">{d.toLocaleDateString(undefined, { weekday: "short" })}</p>
                      <span className={`text-xs font-mono font-bold h-6 w-6 grid place-items-center rounded-full ${isToday ? "bg-gradient-brand text-white" : ""}`}>{d.getDate()}</span>
                    </div>
                    <div className="mt-2 space-y-1">
                      {dts.slice(0, 3).map((t) => {
                        const sub = subjects.find(s => s.id === t.subjectId) ?? subjects[0];
                        return (
                          <div key={t.id} className="text-[10px] truncate px-1.5 py-0.5 rounded font-medium" style={{ background: sub.soft, color: sub.color }}>
                            {t.title}
                          </div>
                        );
                      })}
                      {dts.length > 3 && <p className="text-[10px] text-muted-foreground">+{dts.length - 3} more</p>}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1.5">
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <p key={i} className="text-xs text-center font-medium text-muted-foreground pb-2">{d}</p>
              ))}
              {monthDays.map((d, i) => {
                if (!d) return <div key={i} />;
                const iso = isoOf(d);
                const dts = dayTasks(iso);
                const isToday = iso === new Date().toISOString().slice(0, 10);
                const isSel = iso === selected;
                return (
                  <button
                    key={iso}
                    onClick={() => setSelected(iso)}
                    className={`aspect-square rounded-lg border text-xs flex flex-col items-center justify-center relative transition-all ${
                      isSel ? "border-primary bg-gradient-soft" : "border-border hover:border-primary/40"
                    }`}
                  >
                    <span className={`font-mono ${isToday ? "text-primary font-bold" : ""}`}>{d.getDate()}</span>
                    {dts.length > 0 && <div className="flex gap-0.5 mt-1">{dts.slice(0, 3).map((t) => <span key={t.id} className="h-1 w-1 rounded-full" style={{ background: (subjects.find(s => s.id === t.subjectId) ?? subjects[0]).color }} />)}</div>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Side panel */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <h3 className="font-display font-semibold mb-1">{new Date(selected).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</h3>
          <p className="text-xs text-muted-foreground mb-4">{selectedTasks.length} task(s) · drag to reorder</p>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={selectedTasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {selectedTasks.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground text-sm">
                    <p>No tasks yet for this day.</p>
                  </div>
                )}
                {selectedTasks.map((t) => (
                  <SortableTask
                    key={t.id}
                    task={t}
                    onToggle={() => updateTask(t.id, { done: !t.done })}
                    onDelete={() => deleteTask(t.id)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      </div>
    </div>
  );
};

export default Planner;