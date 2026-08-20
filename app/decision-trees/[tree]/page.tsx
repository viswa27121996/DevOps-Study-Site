import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { TroubleshootingTree } from "@/components/content/TroubleshootingTree";
import { getAllDecisionTreeParams, getDecisionTree } from "@/lib/content-registry";

export function generateStaticParams() {
  return getAllDecisionTreeParams();
}

export default async function DecisionTreeDetailPage({
  params,
}: {
  params: Promise<{ tree: string }>;
}) {
  const { tree: slug } = await params;
  const tree = getDecisionTree(slug);
  if (!tree) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 lg:px-8">
      <Link
        href="/decision-trees"
        className="mb-6 flex items-center gap-1.5 text-xs text-fg-subtle hover:text-fg"
      >
        <Icon name="ArrowLeft" size={13} /> Back to decision trees
      </Link>
      <h1 className="mb-2 text-2xl font-bold tracking-tight text-fg">{tree.title}</h1>
      <p className="mb-6 text-sm text-fg-muted">{tree.description}</p>
      <TroubleshootingTree root={tree.root} />
    </div>
  );
}
