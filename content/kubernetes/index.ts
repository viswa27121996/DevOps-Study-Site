import type { Chapter } from "../schema";
import { kubernetesFundamentals } from "./fundamentals";
import { kubernetesNetworkingStorage } from "./networking-storage";

export const kubernetesChapters: Chapter[] = [kubernetesFundamentals, kubernetesNetworkingStorage];
