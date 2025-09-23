/**
 * Tests for function configuration migration support in FlowEditor
 */

import { describe, it, expect } from 'vitest';
import { migrateStatePropertiesToFlow, needsMigration } from '$lib/migration';
import type { LegacyNode, Node, FunctionConfig, FunctionPayloadParameter } from '$lib/types';

describe('FlowEditor Function Configuration Migration', () => {
  it('should ensure existing flows load correctly without function configs', () => {
    // Create legacy nodes without function configs
    const legacyNodes: LegacyNode[] = [
      {
        id: 'legacy-ask',
        type: 'ask',
        name: 'Legacy Ask',
        x: 100,
        y: 100,
        selected: false,
        transitions: [],
        managementInfo: [],
        prompts: [],
        properties: [
          { id: 'prop-1', name: 'testProp', type: 'String' }
        ],
        propertyValues: [
          { id: 'val-1', propertyName: 'testProp', value: 'test value' }
        ]
      },
      {
        id: 'legacy-lookup',
        type: 'lookup',
        name: 'Legacy Lookup',
        x: 200,
        y: 200,
        selected: false,
        transitions: [],
        managementInfo: [],
        prompts: [],
        properties: [],
        propertyValues: []
      }
    ];

    // Verify migration is needed
    expect(needsMigration(legacyNodes)).toBe(true);

    // Perform migration
    const migrationResult = migrateStatePropertiesToFlow(legacyNodes);

    // Verify migration completed successfully
    expect(migrationResult.updatedNodes).toHaveLength(2);
    expect(migrationResult.flowProperties).toHaveLength(1);
    expect(migrationResult.migrationReport.propertiesMigrated).toBe(1);

    // Verify nodes don't have function configs (they shouldn't)
    expect(migrationResult.updatedNodes[0].functionConfig).toBeUndefined();
    expect(migrationResult.updatedNodes[1].functionConfig).toBeUndefined();

    // Verify nodes have proper structure
    expect(migrationResult.updatedNodes[0].type).toBe('ask');
    expect(migrationResult.updatedNodes[1].type).toBe('lookup');
    expect(migrationResult.updatedNodes[0].propertyOverrides).toHaveLength(1);
    expect(migrationResult.updatedNodes[1].propertyOverrides).toHaveLength(0);
  });

  it('should preserve function configs during migration when they exist', () => {
    const functionConfig: FunctionConfig = {
      functionName: 'migration-test-function',
      payloadParameters: [
        {
          id: 'param-1',
          name: 'testParam',
          variableReference: 'session-var-test',
          variableType: 'sessionVariable'
        }
      ] as FunctionPayloadParameter[]
    };

    // Create legacy nodes with function config on one node
    const legacyNodes: LegacyNode[] = [
      {
        id: 'legacy-lookup-with-function',
        type: 'lookup',
        name: 'Legacy Lookup with Function',
        x: 300,
        y: 250,
        selected: false,
        transitions: [],
        managementInfo: [],
        prompts: [],
        properties: [
          { id: 'prop-1', name: 'legacyProp', type: 'Integer' }
        ],
        propertyValues: [
          { id: 'val-1', propertyName: 'legacyProp', value: '42' }
        ],
        functionConfig // This should be preserved during migration
      } as any, // Cast to any because LegacyNode doesn't include functionConfig in its type
      {
        id: 'legacy-ask',
        type: 'ask',
        name: 'Legacy Ask',
        x: 100,
        y: 100,
        selected: false,
        transitions: [],
        managementInfo: [],
        prompts: [],
        properties: [],
        propertyValues: []
      }
    ];

    // Verify migration is needed
    expect(needsMigration(legacyNodes)).toBe(true);

    // Perform migration
    const migrationResult = migrateStatePropertiesToFlow(legacyNodes);

    // Verify migration completed successfully
    expect(migrationResult.updatedNodes).toHaveLength(2);
    expect(migrationResult.flowProperties).toHaveLength(1);

    // Verify function config is preserved on the lookup node
    const lookupNode = migrationResult.updatedNodes[0];
    expect(lookupNode.functionConfig).toBeDefined();
    expect(lookupNode.functionConfig!.functionName).toBe('migration-test-function');
    expect(lookupNode.functionConfig!.payloadParameters).toHaveLength(1);
    expect(lookupNode.functionConfig!.payloadParameters[0].name).toBe('testParam');

    // Verify the ask node doesn't have function config
    const askNode = migrationResult.updatedNodes[1];
    expect(askNode.functionConfig).toBeUndefined();

    // Verify legacy properties were migrated correctly
    expect(lookupNode.propertyOverrides).toHaveLength(1);
    expect(lookupNode.propertyOverrides[0].value).toBe('42');
  });

  it('should test loading legacy flows and verify no errors occur', () => {
    // Create a complex legacy flow structure
    const legacyNodes: LegacyNode[] = [
      {
        id: 'start-node',
        type: 'ask',
        name: 'Start Node',
        x: 50,
        y: 50,
        selected: false,
        transitions: [
          {
            id: 'trans-1',
            label: 'Next',
            type: 'Always',
            targetNodeId: 'lookup-node'
          }
        ],
        managementInfo: [],
        prompts: [],
        properties: [
          { id: 'prop-1', name: 'startMessage', type: 'String' },
          { id: 'prop-2', name: 'timeout', type: 'Integer' }
        ],
        propertyValues: [
          { id: 'val-1', propertyName: 'startMessage', value: 'Welcome!' },
          { id: 'val-2', propertyName: 'timeout', value: '30' }
        ]
      },
      {
        id: 'lookup-node',
        type: 'lookup',
        name: 'Lookup Node',
        x: 200,
        y: 150,
        selected: false,
        transitions: [
          {
            id: 'trans-2',
            label: 'Success',
            type: 'Always',
            targetNodeId: 'end-node'
          }
        ],
        managementInfo: [],
        prompts: [],
        properties: [
          { id: 'prop-3', name: 'lookupType', type: 'String' }
        ],
        propertyValues: [
          { id: 'val-3', propertyName: 'lookupType', value: 'user' }
        ]
      },
      {
        id: 'end-node',
        type: 'play',
        name: 'End Node',
        x: 350,
        y: 250,
        selected: false,
        transitions: [],
        managementInfo: [],
        prompts: [],
        properties: [],
        propertyValues: []
      }
    ];

    // Verify migration is needed
    expect(needsMigration(legacyNodes)).toBe(true);

    // Perform migration - this should not throw any errors
    let migrationResult;
    expect(() => {
      migrationResult = migrateStatePropertiesToFlow(legacyNodes);
    }).not.toThrow();

    // Verify migration results
    expect(migrationResult!.updatedNodes).toHaveLength(3);
    expect(migrationResult!.flowProperties).toHaveLength(3);
    expect(migrationResult!.migrationReport.propertiesMigrated).toBe(3);
    expect(migrationResult!.migrationReport.overridesCreated).toBe(3);

    // Verify all nodes are properly structured
    migrationResult!.updatedNodes.forEach((node: Node) => {
      expect(node.id).toBeDefined();
      expect(node.type).toBeDefined();
      expect(node.propertyOverrides).toBeDefined();
      expect(Array.isArray(node.propertyOverrides)).toBe(true);
      
      // Verify no legacy properties remain
      expect((node as any).properties).toBeUndefined();
      expect((node as any).propertyValues).toBeUndefined();
    });

    // Verify specific node types and function configs
    const askNode = migrationResult!.updatedNodes.find(n => n.type === 'ask');
    const lookupNode = migrationResult!.updatedNodes.find(n => n.type === 'lookup');
    const playNode = migrationResult!.updatedNodes.find(n => n.type === 'play');

    expect(askNode).toBeDefined();
    expect(lookupNode).toBeDefined();
    expect(playNode).toBeDefined();

    // None of these legacy nodes should have function configs
    expect(askNode!.functionConfig).toBeUndefined();
    expect(lookupNode!.functionConfig).toBeUndefined();
    expect(playNode!.functionConfig).toBeUndefined();
  });

  it('should handle mixed legacy and modern nodes with function configs', () => {
    const functionConfig: FunctionConfig = {
      functionName: 'mixed-migration-function',
      payloadParameters: [
        {
          id: 'param-1',
          name: 'mixedParam',
          variableReference: 'prop-mixed',
          variableType: 'flowProperty'
        }
      ] as FunctionPayloadParameter[]
    };

    // Mix of legacy node with function config and without
    const legacyNodes: LegacyNode[] = [
      {
        id: 'legacy-with-function',
        type: 'lookup',
        name: 'Legacy with Function',
        x: 100,
        y: 100,
        selected: false,
        transitions: [],
        managementInfo: [],
        prompts: [],
        properties: [
          { id: 'prop-1', name: 'legacyProp', type: 'String' }
        ],
        propertyValues: [
          { id: 'val-1', propertyName: 'legacyProp', value: 'legacy value' }
        ],
        functionConfig
      } as any,
      {
        id: 'legacy-without-function',
        type: 'lookup',
        name: 'Legacy without Function',
        x: 200,
        y: 200,
        selected: false,
        transitions: [],
        managementInfo: [],
        prompts: [],
        properties: [
          { id: 'prop-2', name: 'anotherProp', type: 'Boolean' }
        ],
        propertyValues: [
          { id: 'val-2', propertyName: 'anotherProp', value: 'true' }
        ]
        // No functionConfig
      }
    ];

    // Perform migration
    const migrationResult = migrateStatePropertiesToFlow(legacyNodes);

    // Verify migration results
    expect(migrationResult.updatedNodes).toHaveLength(2);
    expect(migrationResult.flowProperties).toHaveLength(2);

    // Find the nodes
    const nodeWithFunction = migrationResult.updatedNodes.find(n => n.name === 'Legacy with Function');
    const nodeWithoutFunction = migrationResult.updatedNodes.find(n => n.name === 'Legacy without Function');

    expect(nodeWithFunction).toBeDefined();
    expect(nodeWithoutFunction).toBeDefined();

    // Verify function config preservation
    expect(nodeWithFunction!.functionConfig).toBeDefined();
    expect(nodeWithFunction!.functionConfig!.functionName).toBe('mixed-migration-function');
    expect(nodeWithoutFunction!.functionConfig).toBeUndefined();

    // Verify both have proper property overrides
    expect(nodeWithFunction!.propertyOverrides).toHaveLength(1);
    expect(nodeWithoutFunction!.propertyOverrides).toHaveLength(1);
    expect(nodeWithFunction!.propertyOverrides[0].value).toBe('legacy value');
    expect(nodeWithoutFunction!.propertyOverrides[0].value).toBe('true');
  });
});