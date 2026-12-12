import {
  Home24Regular, Globe24Regular, Search24Regular, DataBarVertical24Regular, Database24Regular,
  People24Regular, Folder24Regular, Library24Regular, LockClosed24Regular, Apps24Regular,
  DataPie24Regular, Settings24Regular, History24Regular, Navigation24Regular, SignOut24Regular, TaskListLtr24Regular,
  GridDots24Regular, Question24Regular, ArrowSync20Regular, Share20Regular, Print20Regular, Info20Regular,
  Dismiss20Regular, ChevronRight12Regular, Search20Regular, Alert24Regular, Info16Filled,
} from "@fluentui/react-icons";

const MAP = {
  home: Home24Regular, globe: Globe24Regular, search: Search24Regular, score: DataBarVertical24Regular,
  database: Database24Regular, people: People24Regular, folder: Folder24Regular, library: Library24Regular,
  lock: LockClosed24Regular, apps: Apps24Regular, chart: DataPie24Regular, settings: Settings24Regular,
  history: History24Regular, checklist: TaskListLtr24Regular, menu: Navigation24Regular, signout: SignOut24Regular,
  waffle: GridDots24Regular, help: Question24Regular, refresh: ArrowSync20Regular, share: Share20Regular,
  print: Print20Regular, info: Info20Regular, close: Dismiss20Regular, chevron: ChevronRight12Regular,
  search20: Search20Regular, bell: Alert24Regular, infoFilled: Info16Filled,
} as const;

export function Icon({ name, className }: { name: string; className?: string }) {
  const C = MAP[name as keyof typeof MAP] ?? Home24Regular;
  return <C className={className} aria-hidden="true" />;
}
