import { createFileRoute } from "@tanstack/react-router";
import { AnsrSignup } from "@/components/ansr-signup";

export const Route = createFileRoute("/trial")({ component: () => <AnsrSignup /> });
