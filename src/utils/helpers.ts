import type { Workflow, WorkflowEdge, WorkflowNode } from '../type/type';

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getStartNode(workflow: Workflow): WorkflowNode | undefined {
  return workflow.nodes.find(n => n.data.nodeType === 'start');
}

export function getOutgoingEdges(workflow: Workflow, nodeId: string): WorkflowEdge[] {
  return workflow.edges.filter(e => e.source === nodeId);
}

/**
 * Returns workflow step nodes ordered by graph edges reachable from the Start node,
 * with any disconnected step nodes appended sorted by stepNo.
 */
export function getStepNodes(workflow: Workflow): WorkflowNode[] {
  const allSteps = workflow.nodes.filter(n => n.data.nodeType === 'step');
  const startNode = getStartNode(workflow);
  if (!startNode) {
    return [...allSteps].sort((a, b) => (a.data.stepNo ?? 0) - (b.data.stepNo ?? 0));
  }

  const ordered: WorkflowNode[] = [];
  const visited = new Set<string>();
  const queue: WorkflowNode[] = [startNode];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (visited.has(curr.id)) continue;
    visited.add(curr.id);

    if (curr.data.nodeType === 'step') {
      ordered.push(curr);
    }

    const targets = getOutgoingEdges(workflow, curr.id)
      .map(e => workflow.nodes.find(n => n.id === e.target))
      .filter((n): n is WorkflowNode => Boolean(n && !visited.has(n.id)))
      .sort((a, b) => (a.data.stepNo ?? 0) - (b.data.stepNo ?? 0));

    queue.push(...targets);
  }

  const disconnected = allSteps
    .filter(n => !visited.has(n.id))
    .sort((a, b) => (a.data.stepNo ?? 0) - (b.data.stepNo ?? 0));

  return [...ordered, ...disconnected];
}

export function getNextNode(workflow: Workflow, currentNodeId: string): WorkflowNode | undefined {
  const edge = workflow.edges.find(e => e.source === currentNodeId);
  if (!edge) return undefined;
  return workflow.nodes.find(n => n.id === edge.target);
}

/**
 * Resolves the next actionable onboarding node after currentNodeId, automatically passing
 * through single-edge decision nodes while stopping at step, multi-branch decision, or end nodes.
 */
export function resolveNextInteractiveNode(
  workflow: Workflow,
  currentNodeId: string
): WorkflowNode | undefined {
  const visited = new Set<string>([currentNodeId]);
  let candidate = getNextNode(workflow, currentNodeId);

  while (candidate && !visited.has(candidate.id)) {
    visited.add(candidate.id);
    if (candidate.data.nodeType !== 'decision') {
      return candidate;
    }
    const outgoing = getOutgoingEdges(workflow, candidate.id);
    if (outgoing.length !== 1) {
      return candidate;
    }
    candidate = workflow.nodes.find(n => n.id === outgoing[0].target);
  }

  return candidate;
}

export function getPreviousStepNodeId(
  workflow: Workflow,
  currentNodeId: string,
  completedNodeIds: string[]
): string | undefined {
  for (let i = completedNodeIds.length - 1; i >= 0; i--) {
    const id = completedNodeIds[i];
    if (id === currentNodeId) continue;
    const node = workflow.nodes.find(n => n.id === id);
    if (!node) continue;
    if (node.data.nodeType === 'step') return node.id;
    if (node.data.nodeType === 'decision' && getOutgoingEdges(workflow, node.id).length > 1) {
      return node.id;
    }
  }

  const visited = new Set<string>([currentNodeId]);
  let currId = currentNodeId;
  while (true) {
    const prevEdge = workflow.edges.find(e => e.target === currId && !visited.has(e.source));
    if (!prevEdge) return undefined;
    visited.add(prevEdge.source);
    const prevNode = workflow.nodes.find(n => n.id === prevEdge.source);
    if (!prevNode) return undefined;
    if (prevNode.data.nodeType === 'step') return prevNode.id;
    if (prevNode.data.nodeType === 'decision' && getOutgoingEdges(workflow, prevNode.id).length > 1) {
      return prevNode.id;
    }
    if (prevNode.data.nodeType === 'start') return undefined;
    currId = prevNode.id;
  }
}

export function isEndNode(workflow: Workflow, nodeId: string): boolean {
  const node = workflow.nodes.find(n => n.id === nodeId);
  return node?.data.nodeType === 'end';
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function copyToClipboard(text: string): void {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text);
  } else {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
}

export function buildOnboardingUrl(workflowId: string): string {
  return `${window.location.origin}/onboarding/${workflowId}`;
}

export function buildShareUrl(token: string): string {
  return `${window.location.origin}/share/${token}`;
}
