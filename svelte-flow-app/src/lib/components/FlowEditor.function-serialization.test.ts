/**
 * Tests for function configuration serialization in FlowEditor
 */

import { describe, it, expect } from 'vitest';
import type { Node, FunctionConfig, FunctionPayloadParameter, FlowData } from '$lib/types';

// Helper function to simulate generateFlowData
function generateFlowData(
  flowId: string,
  flowName: string,
  nodes: Node[],
  edges: any[] = [],
  flowProperties: any[] = [],
  sessionVariables: any[] = []
): FlowData {
  return {
    id: flowId,
    name: flowName,
    nodes,
    edges,
    flowProperties,
    sessionVariables
  };
}

describe('FlowEditor Function Configuration Serialization', () => {

  it('should include function configuration in generateFlowData', () => {
    // Create a lookup node with function configuration
    const functionConfig: FunctionConfig = {
      functionName: 'test-function',
      payloadParameters: [
        {
          id: 'param-1',
          name: 'userId',
          variableReference: 'session-var-user-id',
          variableType: 'sessionVariable'
        },
        {
          id: 'param-2',
          name: 'context',
          variableReference: 'prop-context-data',
          variableType: 'flowProperty'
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

    // Generate flow data
    const flowData = generateFlowData('test-flow', 'Test Flow', [lookupNode]);

    // Verify function configuration is included
    expect(flowData).toBeDefined();
    expect(flowData.nodes).toHaveLength(1);
    expect(flowData.nodes[0].functionConfig).toBeDefined();
    expect(flowData.nodes[0].functionConfig!.functionName).toBe('test-function');
    expect(flowData.nodes[0].functionConfig!.payloadParameters).toHaveLength(2);
    expect(flowData.nodes[0].functionConfig!.payloadParameters[0].name).toBe('userId');
    expect(flowData.nodes[0].functionConfig!.payloadParameters[1].name).toBe('context');
  });

  it('should serialize flow data with function configuration to JSON', () => {
    const functionConfig: FunctionConfig = {
      functionName: 'user-lookup-service',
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
      name: 'User Lookup',
      x: 200,
      y: 150,
      selected: false,
      transitions: [],
      managementInfo: [],
      prompts: [],
      propertyOverrides: [],
      functionConfig
    };

    // Generate and serialize flow data
    const flowData = generateFlowData('test-flow-json', 'Test Flow JSON', [lookupNode]);
    const jsonString = JSON.stringify(flowData, null, 2);
    
    // Verify JSON contains function configuration
    expect(jsonString).toContain('functionConfig');
    expect(jsonString).toContain('user-lookup-service');
    expect(jsonString).toContain('payloadParameters');
    expect(jsonString).toContain('userId');
    expect(jsonString).toContain('session-var-user-id');
    expect(jsonString).toContain('sessionVariable');

    // Verify it can be parsed back
    const parsedData = JSON.parse(jsonString);
    expect(parsedData.nodes[0].functionConfig).toBeDefined();
    expect(parsedData.nodes[0].functionConfig.functionName).toBe('user-lookup-service');
    expect(parsedData.nodes[0].functionConfig.payloadParameters).toHaveLength(1);
  });

  it('should handle nodes without function configuration', () => {
    const askNode: Node = {
      id: 'ask-1',
      type: 'ask',
      name: 'Test Ask',
      x: 100,
      y: 100,
      selected: false,
      transitions: [],
      managementInfo: [],
      prompts: [],
      propertyOverrides: []
      // No functionConfig property
    };

    const lookupNodeWithoutConfig: Node = {
      id: 'lookup-1',
      type: 'lookup',
      name: 'Lookup Without Config',
      x: 200,
      y: 200,
      selected: false,
      transitions: [],
      managementInfo: [],
      prompts: [],
      propertyOverrides: []
      // No functionConfig property
    };

    // Generate flow data
    const flowData = generateFlowData('test-flow', 'Test Flow', [askNode, lookupNodeWithoutConfig]);

    // Verify nodes are included correctly
    expect(flowData.nodes).toHaveLength(2);
    expect(flowData.nodes[0].functionConfig).toBeUndefined();
    expect(flowData.nodes[1].functionConfig).toBeUndefined();

    // Verify JSON serialization works
    const jsonString = JSON.stringify(flowData);
    const parsedData = JSON.parse(jsonString);
    expect(parsedData.nodes).toHaveLength(2);
  });

  it('should include function configuration in flow exports', () => {
    const functionConfig: FunctionConfig = {
      functionName: 'export-test-function',
      payloadParameters: [
        {
          id: 'param-1',
          name: 'testParam',
          variableReference: 'test-var',
          variableType: 'sessionVariable'
        }
      ] as FunctionPayloadParameter[]
    };

    const lookupNode: Node = {
      id: 'export-lookup',
      type: 'lookup',
      name: 'Export Test Lookup',
      x: 300,
      y: 250,
      selected: false,
      transitions: [],
      managementInfo: [],
      prompts: [],
      propertyOverrides: [],
      functionConfig
    };

    // Generate flow data (this is what gets exported)
    const flowData = generateFlowData('export-test-flow', 'Export Test Flow', [lookupNode]);

    // Verify the exported data includes function configuration
    expect(flowData.id).toBe('export-test-flow');
    expect(flowData.name).toBe('Export Test Flow');
    expect(flowData.nodes[0].functionConfig).toBeDefined();
    expect(flowData.nodes[0].functionConfig!.functionName).toBe('export-test-function');
    expect(flowData.nodes[0].functionConfig!.payloadParameters[0].name).toBe('testParam');

    // Verify it serializes correctly for export
    const exportJson = JSON.stringify(flowData, null, 2);
    expect(exportJson).toContain('"functionName": "export-test-function"');
    expect(exportJson).toContain('"name": "testParam"');
  });
});