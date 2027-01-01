import React, { useMemo } from 'react';
import { ReactFlow, Background, Controls, MiniMap, type NodeTypes } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { Workflow } from '../../type/type';
import WorkflowNode from '../admin/WorkflowNode';
import Box from '@mui/material/Box';

const nodeTypes: NodeTypes = { default: WorkflowNode };

interface WorkflowPreviewProps {
  workflow: Workflow;
  highlightNodeId?: string;
}

const WorkflowPreview: React.FC<WorkflowPreviewProps> = ({ workflow, highlightNodeId }) => {
  const nodes = useMemo(
    () =>
      workflow.nodes.map(n => ({
        ...n,
        selected: n.id === highlightNodeId,
      })),
    [workflow.nodes, highlightNodeId]
  );

  return (
    <Box sx={{ width: '100%', height: '100%', minHeight: 400, borderRadius: 2, overflow: 'hidden', border: 1, borderColor: 'divider' }}>
      <ReactFlow
        nodes={nodes}
        edges={workflow.edges}
        nodeTypes={nodeTypes}
        fitView
        panOnDrag={false}
        zoomOnScroll={false}
        zoomOnDoubleClick={false}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={16} size={1} color="rgba(92,79,74,0.08)" />
        <Controls showInteractive={false} />
        <MiniMap
          nodeStrokeWidth={3}
          nodeColor={n => {
            const t = (n.data as { nodeType?: string }).nodeType;
            if (t === 'start') return '#27AE60';
            if (t === 'end') return '#C0392B';
            if (t === 'decision') return '#E67E22';
            return '#5C4F4A';
          }}
          style={{ background: '#F7F4F1', border: '1px solid rgba(92,79,74,0.18)', borderRadius: 8 }}
          maskColor="rgba(92,79,74,0.06)"
        />
      </ReactFlow>
    </Box>
  );
};

export default WorkflowPreview;