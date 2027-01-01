import React, { useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import type { RootState } from '../../app/store';
import { saveNodeValues, advanceNode } from '../../features/store/sessionsSlice';
import {
  getOutgoingEdges,
  getPreviousStepNodeId,
  getStepNodes,
  isEndNode,
  resolveNextInteractiveNode,
} from '../../utils/helpers';
import DynamicForm from '../../components/consumer/DynamicForm';
import StepperNav from '../../components/consumer/StepperNav';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';

const OnboardingStep: React.FC = () => {
  const { workflowId, nodeId } = useParams<{ workflowId: string; nodeId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const sessionId = searchParams.get('session') ?? '';

  const workflow = useSelector((s: RootState) =>
    s.workflows.workflows.find(w => w.id === workflowId)
  );
  const session = useSelector((s: RootState) =>
    s.sessions.sessions.find(s => s.sessionId === sessionId)
  );
  const forms = useSelector((s: RootState) => s.forms.forms);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [nodeId]);

  if (!workflow || !session) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 2, p: 3 }}>
        <Typography variant="h2" sx={{ lineHeight: 1 }}>⚠️</Typography>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Session not found</Typography>
        <Typography variant="body2" color="text.secondary">Please return to the onboarding start link.</Typography>
        <Button variant="contained" onClick={() => navigate(`/onboarding/${workflowId}`)} sx={{ fontWeight: 600 }}>← Back to Start</Button>
      </Box>
    );
  }

  const currentNode = workflow.nodes.find(n => n.id === nodeId);
  if (!currentNode) return <LoadingSpinner message="Loading step…" />;

  const stepNodes = getStepNodes(workflow);
  const stepsForStepper = stepNodes.map((n, idx) => ({
    id: n.id,
    label: n.data.label as string,
    stepNo: idx + 1,
  }));

  const currentStepIdx = stepNodes.findIndex(n => n.id === currentNode.id);
  const currentStepNo = currentStepIdx >= 0 ? currentStepIdx + 1 : ((currentNode.data.stepNo as number) ?? 1);

  const prevStepNodeId = getPreviousStepNodeId(workflow, currentNode.id, session.completedNodeIds);

  const handleBack = () => {
    if (prevStepNodeId) {
      navigate(`/onboarding/${workflowId}/step/${prevStepNodeId}?session=${sessionId}`);
    } else {
      navigate(`/onboarding/${workflowId}`);
    }
  };

  if (currentNode.data.nodeType === 'decision') {
    const outgoingEdges = getOutgoingEdges(workflow, currentNode.id);

    const handleChooseBranch = (targetId: string, branchLabel: string) => {
      dispatch(saveNodeValues({ sessionId, nodeId: currentNode.id, values: { choice: branchLabel } }));
      const resolved =
        workflow.nodes.find(n => n.id === targetId)?.data.nodeType === 'decision'
          ? resolveNextInteractiveNode(workflow, targetId)
          : workflow.nodes.find(n => n.id === targetId);

      const destination = resolved ?? workflow.nodes.find(n => n.id === targetId);
      const nextId = destination?.id ?? currentNode.id;
      dispatch(advanceNode({ sessionId, completedNodeId: currentNode.id, nextNodeId: nextId }));

      if (!destination || isEndNode(workflow, destination.id)) {
        navigate(`/onboarding/${workflowId}/review?session=${sessionId}`);
      } else {
        navigate(`/onboarding/${workflowId}/step/${destination.id}?session=${sessionId}`);
      }
    };

    return (
      <Box sx={{ maxWidth: 680, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 0 }}>
        <Box sx={{ px: 2, pt: 2, pb: 0 }}>
          <StepperNav
            steps={stepsForStepper}
            currentStepNo={currentStepNo}
            currentStepId={currentNode.id}
            completedStepIds={session.completedNodeIds}
          />
        </Box>

        <Box sx={{ p: 3 }}>
          <Paper variant="outlined" sx={{ borderRadius: 2.5, p: 3, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            <Box>
              <Chip label="Decision Step" size="small" color="warning" variant="outlined" sx={{ fontWeight: 600, mb: 1 }} />
              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                {currentNode.data.label as string}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Select how you would like to proceed.
              </Typography>
            </Box>

            {outgoingEdges.length === 0 ? (
              <Button
                variant="contained"
                onClick={() => navigate(`/onboarding/${workflowId}/review?session=${sessionId}`)}
                sx={{ alignSelf: 'flex-start', fontWeight: 600 }}
              >
                Continue to Review →
              </Button>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                {outgoingEdges.map(edge => {
                  const targetNode = workflow.nodes.find(n => n.id === edge.target);
                  const branchLabel =
                    (typeof edge.label === 'string' && edge.label.trim()) ||
                    (targetNode?.data.label as string | undefined) ||
                    'Continue';
                  return (
                    <Button
                      key={edge.id}
                      variant="outlined"
                      size="large"
                      onClick={() => handleChooseBranch(edge.target, branchLabel)}
                      sx={{ justifyContent: 'space-between', fontWeight: 600, py: 1.5, px: 2.5 }}
                    >
                      <span>{branchLabel}</span>
                      <span>→</span>
                    </Button>
                  );
                })}
              </Box>
            )}

            <Box sx={{ pt: 1, borderTop: 1, borderColor: 'divider' }}>
              <Button variant="text" onClick={handleBack} sx={{ fontWeight: 600 }}>
                ← Back
              </Button>
            </Box>
          </Paper>
        </Box>
      </Box>
    );
  }

  const formSchemaId = currentNode.data.formSchemaId as string | undefined;
  const form = forms.find(f => f.id === formSchemaId);
  const nextNode = resolveNextInteractiveNode(workflow, currentNode.id);
  const isLast = !nextNode || isEndNode(workflow, nextNode.id);

  const handleSubmit = (values: Record<string, unknown>) => {
    dispatch(saveNodeValues({ sessionId, nodeId: currentNode.id, values }));
    if (isLast) {
      dispatch(advanceNode({ sessionId, completedNodeId: currentNode.id, nextNodeId: nextNode?.id ?? currentNode.id }));
      navigate(`/onboarding/${workflowId}/review?session=${sessionId}`);
    } else if (nextNode) {
      dispatch(advanceNode({ sessionId, completedNodeId: currentNode.id, nextNodeId: nextNode.id }));
      navigate(`/onboarding/${workflowId}/step/${nextNode.id}?session=${sessionId}`);
    }
  };

  if (!form) {
    return (
      <Box sx={{ maxWidth: 560, mx: 'auto', p: 3 }}>
        <Paper variant="outlined" sx={{ borderRadius: 2, p: 3, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'center' }}>
          <Typography variant="h2" sx={{ lineHeight: 1 }}>📋</Typography>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>No form configured</Typography>
          <Typography variant="body2" color="text.secondary">This step has no form attached. Please contact the administrator.</Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="outlined" onClick={handleBack} sx={{ fontWeight: 600 }}>← Back</Button>
            {isLast ? (
              <Button
                variant="contained"
                onClick={() => {
                  dispatch(advanceNode({ sessionId, completedNodeId: currentNode.id, nextNodeId: nextNode?.id ?? currentNode.id }));
                  navigate(`/onboarding/${workflowId}/review?session=${sessionId}`);
                }}
                sx={{ fontWeight: 600 }}
              >
                Continue to Review →
              </Button>
            ) : nextNode && (
              <Button
                variant="contained"
                onClick={() => {
                  dispatch(advanceNode({ sessionId, completedNodeId: currentNode.id, nextNodeId: nextNode.id }));
                  navigate(`/onboarding/${workflowId}/step/${nextNode.id}?session=${sessionId}`);
                }}
                sx={{ fontWeight: 600 }}
              >
                Skip to Next →
              </Button>
            )}
          </Box>
        </Paper>
      </Box>
    );
  }

  const savedValues = session.valuesByNodeId[currentNode.id] as Record<string, string | number | boolean> | undefined;

  return (
    <Box sx={{ maxWidth: 680, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 0 }}>
      <Box sx={{ px: 2, pt: 2, pb: 0 }}>
        <StepperNav
          steps={stepsForStepper}
          currentStepNo={currentStepNo}
          currentStepId={currentNode.id}
          completedStepIds={session.completedNodeIds}
        />
      </Box>

      <Box sx={{ p: 3 }}>
        <Box sx={{ mb: 2.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Chip
            label={`Step ${currentStepNo} of ${stepNodes.length}`}
            size="small"
            color="primary"
            variant="outlined"
            sx={{ alignSelf: 'flex-start', fontWeight: 600 }}
          />
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            {currentNode.data.label as string}
          </Typography>
        </Box>

        <DynamicForm
          schema={form}
          initialValues={savedValues}
          onSubmit={handleSubmit}
          onBack={handleBack}
          isFirstStep={!prevStepNodeId}
          isLastStep={isLast}
        />
      </Box>
    </Box>
  );
};

export default OnboardingStep;