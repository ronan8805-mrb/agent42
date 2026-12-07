import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/views/pages";

export const Route = createFileRoute("/")({ component: HomePage });
