import { NotFoundView } from "@/components/shell/not-found-view";

// notFound() inside the app shell: the shell already provides <main> and the navigation.
export default function AppNotFound() {
  return <NotFoundView />;
}
