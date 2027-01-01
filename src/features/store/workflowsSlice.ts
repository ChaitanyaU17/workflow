import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Workflow, WorkflowNode, WorkflowEdge, WorkflowsState } from '../../type/type';

export const seedWorkflows: Workflow[] = [
  {
    id: 'wf-demo-001',
    name: 'Customer Account Onboarding (Demo)',
    status: 'published',
    createdBy: 'superadmin',
    nodes: [
      {
        id: 'n-demo-start',
        type: 'default',
        position: { x: 60, y: 180 },
        data: { label: 'Start', nodeType: 'start' },
      },
      {
        id: 'n-demo-step-1',
        type: 'default',
        position: { x: 260, y: 180 },
        data: { label: 'Personal Information', nodeType: 'step', stepNo: 1, formSchemaId: 'fs-personal' },
      },
      {
        id: 'n-demo-step-2',
        type: 'default',
        position: { x: 480, y: 180 },
        data: { label: 'Contact Details', nodeType: 'step', stepNo: 2, formSchemaId: 'fs-contact' },
      },
      {
        id: 'n-demo-step-3',
        type: 'default',
        position: { x: 700, y: 180 },
        data: { label: 'Identity Verification', nodeType: 'step', stepNo: 3, formSchemaId: 'fs-identity' },
      },
      {
        id: 'n-demo-step-4',
        type: 'default',
        position: { x: 920, y: 180 },
        data: { label: 'Financial Information', nodeType: 'step', stepNo: 4, formSchemaId: 'fs-financial' },
      },
      {
        id: 'n-demo-end',
        type: 'default',
        position: { x: 1140, y: 180 },
        data: { label: 'Complete', nodeType: 'end' },
      },
    ],
    edges: [
      { id: 'e-demo-1', source: 'n-demo-start', target: 'n-demo-step-1' },
      { id: 'e-demo-2', source: 'n-demo-step-1', target: 'n-demo-step-2' },
      { id: 'e-demo-3', source: 'n-demo-step-2', target: 'n-demo-step-3' },
      { id: 'e-demo-4', source: 'n-demo-step-3', target: 'n-demo-step-4' },
      { id: 'e-demo-5', source: 'n-demo-step-4', target: 'n-demo-end' },
    ],
    createdAt: '2025-06-20T00:00:00.000Z',
    updatedAt: '2025-06-20T00:00:00.000Z',
  },
];

const initialState: WorkflowsState = { workflows: seedWorkflows };

const workflowsSlice = createSlice({
  name: 'workflows',
  initialState,
  reducers: {
    addWorkflow(state, action: PayloadAction<Workflow>) {
      const exists = state.workflows.some(w => w.id === action.payload.id);
      if (!exists) state.workflows.push(action.payload);
    },
    updateWorkflow(state, action: PayloadAction<Workflow>) {
      const idx = state.workflows.findIndex(w => w.id === action.payload.id);
      if (idx !== -1) {
        state.workflows[idx] = { ...action.payload, updatedAt: new Date().toISOString() };
      }
    },
    deleteWorkflow(state, action: PayloadAction<string>) {
      if (seedWorkflows.some(s => s.id === action.payload)) return;
      state.workflows = state.workflows.filter(w => w.id !== action.payload);
    },
    duplicateWorkflow(
      state,
      action: PayloadAction<{ workflowId: string; createdBy: string }>
    ) {
      const orig = state.workflows.find(w => w.id === action.payload.workflowId);
      if (orig) {
        state.workflows.push({
          ...orig,
          id: `wf-${Date.now()}`,
          name: `${orig.name} (Copy)`,
          status: 'draft',
          createdBy: action.payload.createdBy,
          nodes: orig.nodes.map(n => ({
            ...n,
            position: { ...n.position },
            data: { ...n.data },
          })),
          edges: orig.edges.map(e => ({ ...e })),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    },
    updateNodes(state, action: PayloadAction<{ workflowId: string; nodes: WorkflowNode[] }>) {
      const wf = state.workflows.find(w => w.id === action.payload.workflowId);
      if (wf) { wf.nodes = action.payload.nodes; wf.updatedAt = new Date().toISOString(); }
    },
    updateEdges(state, action: PayloadAction<{ workflowId: string; edges: WorkflowEdge[] }>) {
      const wf = state.workflows.find(w => w.id === action.payload.workflowId);
      if (wf) { wf.edges = action.payload.edges; wf.updatedAt = new Date().toISOString(); }
    },
    publishWorkflow(state, action: PayloadAction<string>) {
      const wf = state.workflows.find(w => w.id === action.payload);
      if (wf) { wf.status = 'published'; wf.updatedAt = new Date().toISOString(); }
    },
    updateNodeData(
      state,
      action: PayloadAction<{ workflowId: string; nodeId: string; data: Partial<WorkflowNode['data']> }>
    ) {
      const wf = state.workflows.find(w => w.id === action.payload.workflowId);
      if (wf) {
        const node = wf.nodes.find(n => n.id === action.payload.nodeId);
        if (node) {
          node.data = { ...node.data, ...action.payload.data };
          wf.updatedAt = new Date().toISOString();
        }
      }
    },
  },
});

export const {
  addWorkflow, updateWorkflow, deleteWorkflow, duplicateWorkflow,
  updateNodes, updateEdges, publishWorkflow, updateNodeData,
} = workflowsSlice.actions;

export default workflowsSlice.reducer;