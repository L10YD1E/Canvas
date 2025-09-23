/**
 * Tests for function configuration deserialization in FlowEditor
 */

import { describe, it, expect } from 'vitest';
import type { Node, FunctionConfig, FunctionPayloadParameter, FlowData } from '$lib/types';

// Helper function to simulate loadNewFormat processing
function processFlowData(data: any): FlowData {
  // Process session variables to convert date strings back to Date objects
  const processedSessionVariables = (data.sessionVariables || []).map((sv: any) => {
    const createdAt = sv.createdAt ? new Date(sv.createdAt) : new Date();
    const updatedAt = sv.updatedAt ? new Date(sv.updatedAt) : new Date();

    return {
      ...sv,
      createdAt: isNaN(createdAt.getTime()) ? new Date() : createdAt,
      updatedAt: isNaN(updatedAt.getTime()) ? new Date() : updatedAt
    };
  });

  return {
    id: data.id || `flow-${Date.now()}`,
    name: data.name || 'Untitled Flow',
    nodes: data.nodes,
    edges: data.edges,
    flowProperties: data.flowProperties || [],
    sessionVariables: processedSessionVariables
  };
}

describe('FlowEditor Function Configuration Deserialization', () => {
  it('should handle function configuration in loadFromLocalStorage', () => {
    const functionConfig: FunctionConfig = {
      functionName: 'test-function',
      payloadParameters: [
        {
          id: 'param-1',
          name: 'userId',
          variableReference: 'session-var-user-id',
          variableType: 'sessionVariable'
        }
      ] as FunctionPayloadParameter[]
    };

    const lookupNode: Node = {
      id: 'lookup-1',
      type: 'lookup',
      name: 'Test Lookup',
      x: 100,
      y: 100,
      selected: false,
      transitions: [],
      managementInfo: [],
      prompts: [],
      propertyOverrides: [],
      functionConfig
    };

    const savedData = {
      id: 'test-flow',
      name: 'Test Flow',
      nodes: [lookupNode],
      edges: [],
      flowProperties: [],
      sessionVariables: []
    };

    // Simulate localStorage JSON parsing
    const jsonString = JSON.stringify(savedData);
    const parsedData = JSON.parse(jsonString);

    // Process the data as loadFromLocalStorage would
    const processedData = processFlowData(parsedData);

    // Verify function configuration is preserved
    expect(processedData.nodes).toHaveLength(1);
    expect(processedData.nodes[0].functionConfig).toBeDefined();
    expect(processedData.nodes[0].functionConfig!.functionName).toBe('test-function');
    expect(processedData.nodes[0].functionConfig!.payloadParameters).toHaveLength(1);
    expect(processedData.nodes[0].functionConfig!.payloadParameters[0].name).toBe('userId');
  });

  it('should handle function configuration in loadFlow operations', () => {
    const functionConfig: FunctionConfig = {
      functionName: 'imported-function',
      payloadParameters: [
        {
          id: 'param-1',
          name: 'contextData',
          variableReference: 'prop-context',
          variableType: 'flowProperty'
        },
        {
          id: 'param-2',
          name: 'sessionId',
          variableReference: 'session-var-id',
          variableType: 'sessionVariable'
        }
      ] as FunctionPayloadParameter[]
    };

    const lookupNode: Node = {
      id: 'imported-lookup',
      type: 'lookup',
      name: 'Imported Lookup',
      x: 200,
      y: 150,
      selected: false,
      transitions: [],
      managementInfo: [],
      prompts: [],
      propertyOverrides: [],
      functionConfig
    };

    const importedFlowData = {
      id: 'imported-flow',
      name: 'Imported Flow',
      nodes: [lookupNode],
      edges: [],
      flowProperties: [],
      sessionVariables: []
    };

    // Simulate file import JSON parsing
    const jsonString = JSON.stringify(importedFlowData);
    const parsedData = JSON.parse(jsonString);

    // Process the data as loadNewFormat would
    const processedData = processFlowData(parsedData);

    // Verify function configuration is preserved
    expect(processedData.nodes).toHaveLength(1);
    expect(processedData.nodes[0].functionConfig).toBeDefined();
    expect(processedData.nodes[0].functionConfig!.functionName).toBe('imported-function');
    expect(processedData.nodes[0].functionConfig!.payloadParameters).toHaveLength(2);
    expect(processedData.nodes[0].functionConfig!.payloadParameters[0].name).toBe('contextData');
    expect(processedData.nodes[0].functionConfig!.payloadParameters[1].name).toBe('sessionId');
  });

  it('should ensure backward compatibility with flows without function configs', () => {
    const lookupNodeWithoutConfig: Node = {
      id: 'legacy-lookup',
      type: 'lookup',
      name: 'Legacy Lookup',
      x: 300,
      y: 200,
      selected: false,
      transitions: [],
      managementInfo: [],
      prompts: [],
      propertyOverrides: []
      // No functionConfig property
    };

    const askNode: Node = {
      id: 'ask-1',
      type: 'ask',
      name: 'Ask Node',
      x: 100,
      y: 100,
      selected: false,
      transitions: [],
      managementInfo: [],
      prompts: [],
      propertyOverrides: []
    };

    const legacyFlowData = {
      id: 'legacy-flow',
      name: 'Legacy Flow',
      nodes: [lookupNodeWithoutConfig, askNode],
      edges: [],
      flowProperties: [],
      sessionVariables: []
    };

    // Simulate loading legacy flow data
    const jsonString = JSON.stringify(legacyFlowData);
    const parsedData = JSON.parse(jsonString);

    // Process the data
    const processedData = processFlowData(parsedData);

    // Verify nodes load correctly without function configs
    expect(processedData.nodes).toHaveLength(2);
    expect(processedData.nodes[0].functionConfig).toBeUndefined();
    expect(processedData.nodes[1].functionConfig).toBeUndefined();
    expect(processedData.nodes[0].type).toBe('lookup');
    expect(processedData.nodes[1].type).toBe('ask');
  });

  it('should test flow imports with function configuration data', () => {
    const complexFunctionConfig: FunctionConfig = {
      functionName: 'complex-lookup-service',
      payloadParameters: [
        {
          id: 'param-1',
          name: 'userId',
          variableReference: 'session-var-user-id',
          variableType: 'sessionVariable'
        },
        {
          id: 'param-2',
          name: 'requestContext',
          variableReference: 'prop-request-context',
          variableType: 'flowProperty'
        },
        {
          id: 'param-3',
          name: 'timestamp',
          variableReference: 'session-var-timestamp',
          variableType: 'sessionVariable'
        }
      ] as FunctionPayloadParameter[]
    };

    const lookupNode: Node = {
      id: 'complex-lookup',
      type: 'lookup',
      name: 'Complex Lookup',
      x: 400,
      y: 300,
      selected: false,
      transitions: [
        {
          id: 'trans-1',
          label: 'Success',
          type: 'Always',
          targetNodeId: 'next-node'
        }
      ],
      managementInfo: [],
      prompts: [],
      propertyOverrides: [],
      functionConfig: complexFunctionConfig
    };

    const importData = {
      id: 'complex-import-flow',
      name: 'Complex Import Flow',
      nodes: [lookupNode],
      edges: [
        {
          id: 'edge-1',
          from: 'complex-lookup',
          to: 'next-node',
          transitionId: 'trans-1'
        }
      ],
      flowProperties: [
        {
          id: 'prop-request-context',
          name: 'requestContext',
          type: 'Object',
          defaultValue: '{}',
          description: 'Request context data'
        }
      ],
      sessionVariables: [
        {
          id: 'session-var-user-id',
          name: 'userId',
          type: 'String',
          scope: 'Global',
          value: '',
          createdAt: '2023-01-01T00:00:00.000Z',
          updatedAt: '2023-01-01T00:00:00.000Z'
        }
      ]
    };

    // Simulate complex flow import
    const jsonString = JSON.stringify(importData);
    const parsedData = JSON.parse(jsonString);

    // Process the data
    const processedData = processFlowData(parsedData);

    // Verify all data is preserved including function configuration
    expect(processedData.id).toBe('complex-import-flow');
    expect(processedData.name).toBe('Complex Import Flow');
    expect(processedData.nodes).toHaveLength(1);
    expect(processedData.edges).toHaveLength(1);
    expect(processedData.flowProperties).toHaveLength(1);
    expect(processedData.sessionVariables).toHaveLength(1);

    // Verify function configuration is intact
    const node = processedData.nodes[0];
    expect(node.functionConfig).toBeDefined();
    expect(node.functionConfig!.functionName).toBe('complex-lookup-service');
    expect(node.functionConfig!.payloadParameters).toHaveLength(3);
    
    // Verify parameter references are preserved
    const params = node.functionConfig!.payloadParameters;
    expect(params[0].variableReference).toBe('session-var-user-id');
    expect(params[0].variableType).toBe('sessionVariable');
    expect(params[1].variableReference).toBe('prop-request-context');
    expect(params[1].variableType).toBe('flowProperty');
    expect(params[2].variableReference).toBe('session-var-timestamp');
    expect(params[2].variableType).toBe('sessionVariable');

    // Verify session variables are processed correctly (dates converted)
    expect(processedData.sessionVariables[0].createdAt).toBeInstanceOf(Date);
    expect(processedData.sessionVariables[0].updatedAt).toBeInstanceOf(Date);
  });
});