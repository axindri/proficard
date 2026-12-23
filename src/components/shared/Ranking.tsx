import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ChevronUp, ChevronDown } from "lucide-react";
function Row({
  item,
  index,
  move,
  last,
}: {
  item: string;
  index: number;
  move: (i: number, j: number) => void;
  last: boolean;
}) {
  const s = useSortable({ id: item });
  return (
    <div
      className="rank-row"
      ref={s.setNodeRef}
      style={{
        transform: CSS.Transform.toString(s.transform),
        transition: s.transition,
      }}
    >
      <button
        type="button"
        className="icon-button grip"
        aria-label={"Перетащить " + item}
        {...s.attributes}
        {...s.listeners}
      >
        <GripVertical size={18} />
      </button>
      <span className="rank-number">{index + 1}</span>
      <strong>{item}</strong>
      <button
        className="icon-button"
        aria-label={"Поднять " + item}
        disabled={!index}
        onClick={() => move(index, index - 1)}
      >
        <ChevronUp size={17} />
      </button>
      <button
        className="icon-button"
        aria-label={"Опустить " + item}
        disabled={last}
        onClick={() => move(index, index + 1)}
      >
        <ChevronDown size={17} />
      </button>
    </div>
  );
}
export function Ranking({
  items,
  onChange,
}: {
  items: string[];
  onChange: (items: string[]) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const move = (i: number, j: number) => onChange(arrayMove(items, i, j));
  const end = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id)
      move(items.indexOf(String(active.id)), items.indexOf(String(over.id)));
  };
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={end}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        {items.map((item, index) => (
          <Row
            key={item}
            item={item}
            index={index}
            last={index === items.length - 1}
            move={move}
          />
        ))}
      </SortableContext>
    </DndContext>
  );
}
