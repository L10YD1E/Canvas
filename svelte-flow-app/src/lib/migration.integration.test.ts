import { describe, it, expect } from 'vitest';
import { 
  migrateStatePropertiesToFlow, 
  needsMigration, 
  validateMigratedData,
  migrateFlowDataForSessionVariables,
  needsSessionVariableMigration,
  validateCompleteFlowData
} from './migration';
import type { Node, LegacyNode, PropertyRow, PropertyValueRow, FlowData, SessionVariable } from './types';

describe('Migration Integration Tests', () => {
  it('should handle a complete flow migration scenario', () => {
    // Simulate a real flow with multiple nodes and complex property relationships
    const nodes: LegacyNode[] = [
      {
        id: 'ask-node-1',
        type: 'ask',
        name: 'User Input',
        description: 'Collect user information',
        x: 100,
        y: 100,
        selected: false,
        transitions: [
          { id: 'trans-1', label: 'Continue', type: 'Always', targetNodeId: 'play-node-1' }
        ],
        managementInfo: [],
        prompts: [],
        propertyOverrides: [],
        properties: [
          { id: 'prop-1', name: 'userName', type: 'String' },
          { id: 'prop-2', name: 'userAge', type: 'Integer' },
          { id: 'prop-3', name: 'isVIP', type: 'Boolean' }
        ] as PropertyRow[],
        propertyValues: [
          { id: 'val-1', propertyName: 'userName', value: 'DefaultUser' },
          { id: 'val-2', propertyName: 'userAge', value: '18' },
          { id: 'val-3', propertyName: 'isVIP', value: 'false' } // Default value
        ] as PropertyValueRow[]
      },
      {
        id: 'play-node-1',
        type: 'play',
        name: 'Welcome Message',
        x: 300,
        y: 100,
        selected: false,
        transitions: [
          { id: 'trans-2', label: 'Next', type: 'Always', targetNodeId: 'decision-node-1' }
        ],
        managementInfo: [],
        prompts: [],
        propertyOverrides: [],
        properties: [
          { id: 'prop-4', name: 'userName', type: 'String' }, // Duplicate property
          { id: 'prop-5', name: 'welcomeMessage', type: 'String' }
        ] as PropertyRow[],
        propertyValues: [
          { id: 'val-4', propertyName: 'userName', value: 'VIPUser' },
          { id: 'val-5', propertyName: 'welcomeMessage', value: 'Welcome to our service!' }
        ] as PropertyValueRow[]
      },
      {
        id: 'decision-node-1',
        type: 'decision',
        name: 'Age Check',
        x: 500,
        y: 100,
        selected: false,
        transitions: [
          { id: 'trans-3', label: 'Adult', type: 'Always', targetNodeId: undefined },
          { id: 'trans-4', label: 'Minor', type: 'Always', targetNodeId: undefined }
        ],
        managementInfo: [],
        prompts: [],
        propertyOverrides: [],
        properties: [
          { id: 'prop-6', name: 'userAge', type: 'Integer' }, // Duplicate property
          { id: 'prop-7', name: 'minAge', type: 'Integer' }
        ] as PropertyRow[],
        propertyValues: [
          { id: 'val-6', propertyName: 'userAge', value: '25' },
          { id: 'val-7', propertyName: 'minAge', value: '21' }
        ] as PropertyValueRow[]
      }
    ];

    // Check if migration is needed
    expect(needsMigration(nodes)).toBe(true);

    // Perform migration
    const result = migrateStatePropertiesToFlow(nodes);

    // Verify flow properties were created correctly
    const propertyNames = result.flowProperties.map(p => p.name).sort();
    expect(result.flowProperties).toHaveLength(5);
    expect(propertyNames).toEqual(['isVIP', 'minAge', 'userAge', 'userName', 'welcomeMessage']);

    // Check specific properties
    const userNameProp = result.flowProperties.find(p => p.name === 'userName');
    expect(userNameProp).toBeDefined();
    expect(userNameProp!.type).toBe('String');
    expect(userNameProp!.defaultValue).toBe('');

    const userAgeProp = result.flowProperties.find(p => p.name === 'userAge');
    expect(userAgeProp).toBeDefined();
    expect(userAgeProp!.type).toBe('Integer');
    expect(userAgeProp!.defaultValue).toBe('0');

    const isVIPProp = result.flowProperties.find(p => p.name === 'isVIP');
    expect(isVIPProp).toBeDefined();
    expect(isVIPProp!.type).toBe('Boolean');
    expect(isVIPProp!.defaultValue).toBe('false');

    // Verify nodes were updated correctly
    expect(result.updatedNodes).toHaveLength(3);
    
    // Check first node overrides
    const firstNode = result.updatedNodes[0];
    expect(firstNode.properties).toBeUndefined();
    expect(firstNode.propertyValues).toBeUndefined();
    expect(firstNode.propertyOverrides).toHaveLength(2); // userName and userAge (isVIP is default)

    // Check second node overrides
    const secondNode = result.updatedNodes[1];
    expect(secondNode.propertyOverrides).toHaveLength(2); // userName and welcomeMessage

    // Check third node overrides
    const thirdNode = result.updatedNodes[2];
    expect(thirdNode.propertyOverrides).toHaveLength(2); // userAge and minAge

    // Verify migration report
    expect(result.migrationReport.propertiesFound).toBe(7); // Total properties across all nodes
    expect(result.migrationReport.propertiesMigrated).toBe(5); // Unique properties
    expect(result.migrationReport.overridesCreated).toBe(6); // Total overrides created
    expect(result.migrationReport.validationErrors).toHaveLength(0);

    // Validate the migrated data
    const validation = validateMigratedData(result.flowProperties, result.updatedNodes);
    expect(validation.isValid).toBe(true);
    expect(validation.errors).toHaveLength(0);

    // Verify that migration is no longer needed
    expect(needsMigration(result.updatedNodes)).toBe(false);
  });

  it('should handle edge cases in a complex flow', () => {
    const nodes: Node[] = [
      {
        id: 'node-with-issues',
        type: 'ask',
        x: 0,
        y: 0,
        selected: false,
        transitions: [],
        managementInfo: [],
        prompts: [],
        propertyOverrides: [],
        properties: [
          { id: 'prop-1', name: '', type: 'String' }, // Empty name
          { id: 'prop-2', name: 'validProp', type: 'Integer' },
          { id: 'prop-3', name: 'conflictProp', type: 'String' }
        ] as PropertyRow[],
        propertyValues: [
          { id: 'val-1', propertyName: '', value: 'ignored' }, // Empty property name
          { id: 'val-2', propertyName: 'validProp', value: 'invalid-number' }, // Invalid value
          { id: 'val-3', propertyName: 'nonExistent', value: 'orphaned' }, // No corresponding property
          { id: 'val-4', propertyName: 'conflictProp', value: 'valid-value' }
        ] as PropertyValueRow[]
      },
      {
        id: 'node-with-conflicts',
        type: 'play',
        x: 100,
        y: 100,
        selected: false,
        transitions: [],
        managementInfo: [],
        prompts: [],
        propertyOverrides: [],
        properties: [
          { id: 'prop-4', name: 'conflictProp', type: 'Integer' } // Type conflict
        ] as PropertyRow[],
        propertyValues: [
          { id: 'val-5', propertyName: 'conflictProp', value: '42' }
        ] as PropertyValueRow[]
      }
    ];

    const result = migrateStatePropertiesToFlow(nodes);

    // Should create only valid properties
    expect(result.flowProperties).toHaveLength(2); // validProp and conflictProp
    
    // Should report validation errors
    expect(result.migrationReport.validationErrors.length).toBeGreaterThan(0);
    
    // Check specific error messages
    const errors = result.migrationReport.validationErrors;
    expect(errors.some(e => e.includes('Property with empty name'))).toBe(true);
    expect(errors.some(e => e.includes('Invalid value "invalid-number"'))).toBe(true);
    expect(errors.some(e => e.includes('Property value for "nonExistent"'))).toBe(true);
    expect(errors.some(e => e.includes('conflicting types'))).toBe(true);

    // Should still create valid overrides where possible
    const firstNode = result.updatedNodes[0];
    expect(firstNode.propertyOverrides).toHaveLength(1); // Only conflictProp override

    const secondNode = result.updatedNodes[1];
    expect(secondNode.propertyOverrides).toHaveLength(1); // conflictProp override with different value
  });

  it('should preserve node structure and metadata during migration', () => {
    const originalNode: Node = {
      id: 'test-node',
      type: 'ask',
      name: 'Test Node',
      description: 'A test node for migration',
      x: 150,
      y: 200,
      selected: true,
      transitions: [
        { id: 'trans-1', label: 'Yes', type: 'Always', targetNodeId: 'next-node' },
        { id: 'trans-2', label: 'No', type: 'Always', targetNodeId: undefined }
      ],
      managementInfo: [
        { id: 'mi-1', condition: 'test', event: 'EVENT1', eventData: 'data1' }
      ],
      prompts: [
        { id: 'prompt-1', promptGroup: 'Audio-Initial', condition: '', prompt: 'Hello' }
      ],
      propertyOverrides: [],
      properties: [
        { id: 'prop-1', name: 'testProp', type: 'String' }
      ] as PropertyRow[],
      propertyValues: [
        { id: 'val-1', propertyName: 'testProp', value: 'testValue' }
      ] as PropertyValueRow[]
    };

    const result = migrateStatePropertiesToFlow([originalNode]);
    const migratedNode = result.updatedNodes[0];

    // Verify all non-property fields are preserved
    expect(migratedNode.id).toBe(originalNode.id);
    expect(migratedNode.type).toBe(originalNode.type);
    expect(migratedNode.name).toBe(originalNode.name);
    expect(migratedNode.description).toBe(originalNode.description);
    expect(migratedNode.x).toBe(originalNode.x);
    expect(migratedNode.y).toBe(originalNode.y);
    expect(migratedNode.selected).toBe(originalNode.selected);
    expect(migratedNode.transitions).toEqual(originalNode.transitions);
    expect(migratedNode.managementInfo).toEqual(originalNode.managementInfo);
    expect(migratedNode.prompts).toEqual(originalNode.prompts);

    // Verify legacy properties are removed
    expect(migratedNode.properties).toBeUndefined();
    expect(migratedNode.propertyValues).toBeUndefined();

    // Verify new property overrides are added
    expect(migratedNode.propertyOverrides).toHaveLength(1);
    expect(migratedNode.propertyOverrides[0].value).toBe('testValue');
  });

  describe('Session Variable Migration Integration', () => {
    it('should handle complete flow migration with session variables', () => {
      const flowData = {
        id: 'test-flow',
        name: 'Test Flow with Session Variables',
        nodes: [
          {
            id: 'node1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [],
            managementInfo: [],
            prompts: [],
            propertyOverrides: [],
            properties: [
              { id: 'prop1', name: 'userName', type: 'String' }
            ] as PropertyRow[],
            propertyValues: [
              { id: 'val1', propertyName: 'userName', value: 'John' }
            ] as PropertyValueRow[]
          }
        ],
        edges: [],
        flowProperties: [],
        // Missing sessionVariables field - needs migration
      };

      // Check if session variable migration is needed
      expect(needsSessionVariableMigration(flowData)).toBe(true);

      // Migrate session variables
      const migratedFlowData = migrateFlowDataForSessionVariables(flowData);

      // Check if property migration is needed
      expect(needsMigration(migratedFlowData.nodes)).toBe(true);

      // Migrate properties
      const propertyMigration = migrateStatePropertiesToFlow(migratedFlowData.nodes);

      // Create complete migrated flow
      const completeFlowData: FlowData = {
        ...migratedFlowData,
        nodes: propertyMigration.updatedNodes,
        flowProperties: propertyMigration.flowProperties
      };

      // Validate complete flow data
      const validation = validateCompleteFlowData(completeFlowData);

      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
      expect(completeFlowData.sessionVariables).toEqual([]);
      expect(completeFlowData.flowProperties).toHaveLength(1);
      expect(completeFlowData.nodes[0].propertyOverrides).toHaveLength(1);
    });

    it('should handle flow with existing session variables needing date migration', () => {
      const flowData = {
        id: 'test-flow',
        name: 'Test Flow',
        nodes: [],
        edges: [],
        flowProperties: [],
        sessionVariables: [
          {
            id: 'var1',
            name: 'existingVar',
            type: 'String',
            scope: 'Local',
            value: 'test'
            // Missing dates
          },
          {
            id: 'var2',
            name: 'partialVar',
            type: 'Integer',
            scope: 'Global',
            value: '42',
            createdAt: '2023-01-01T00:00:00.000Z'
            // Missing updatedAt
          }
        ]
      };

      expect(needsSessionVariableMigration(flowData)).toBe(true);

      const migratedFlowData = migrateFlowDataForSessionVariables(flowData);
      const validation = validateCompleteFlowData(migratedFlowData);

      expect(validation.isValid).toBe(true);
      expect(migratedFlowData.sessionVariables).toHaveLength(2);
      expect(migratedFlowData.sessionVariables[0].createdAt).toBeInstanceOf(Date);
      expect(migratedFlowData.sessionVariables[0].updatedAt).toBeInstanceOf(Date);
      expect(migratedFlowData.sessionVariables[1].createdAt).toBeInstanceOf(Date);
      expect(migratedFlowData.sessionVariables[1].updatedAt).toBeInstanceOf(Date);
    });

    it('should handle complex flow with both property and session variable migrations', () => {
      const complexFlowData = {
        id: 'complex-flow',
        name: 'Complex Migration Flow',
        nodes: [
          {
            id: 'ask-node',
            type: 'ask',
            name: 'User Input',
            x: 100,
            y: 100,
            selected: false,
            transitions: [{ id: 'trans1', label: 'Continue', type: 'Always', targetNodeId: 'play-node' }],
            managementInfo: [],
            prompts: [],
            propertyOverrides: [],
            properties: [
              { id: 'prop1', name: 'userName', type: 'String' },
              { id: 'prop2', name: 'userAge', type: 'Integer' }
            ] as PropertyRow[],
            propertyValues: [
              { id: 'val1', propertyName: 'userName', value: 'Alice' },
              { id: 'val2', propertyName: 'userAge', value: '30' }
            ] as PropertyValueRow[]
          },
          {
            id: 'play-node',
            type: 'play',
            name: 'Welcome',
            x: 300,
            y: 100,
            selected: false,
            transitions: [],
            managementInfo: [],
            prompts: [],
            propertyOverrides: [],
            properties: [
              { id: 'prop3', name: 'userName', type: 'String' }, // Duplicate
              { id: 'prop4', name: 'welcomeMsg', type: 'String' }
            ] as PropertyRow[],
            propertyValues: [
              { id: 'val3', propertyName: 'userName', value: 'Bob' },
              { id: 'val4', propertyName: 'welcomeMsg', value: 'Welcome!' }
            ] as PropertyValueRow[]
          }
        ],
        edges: [
          {
            id: 'edge1',
            from: 'ask-node',
            to: 'play-node',
            transitionId: 'trans1'
          }
        ],
        flowProperties: [], // Will be populated by migration
        sessionVariables: [
          {
            id: 'session1',
            name: 'sessionCounter',
            type: 'Integer',
            scope: 'Global',
            value: '0'
            // Missing dates
          },
          {
            id: 'session2',
            name: 'userPreferences',
            type: 'Map',
            scope: 'Local',
            value: '{"theme": "dark", "language": "en"}',
            createdAt: '2023-01-01T00:00:00.000Z'
            // Missing updatedAt
          }
        ]
      };

      // Check migration needs
      expect(needsMigration(complexFlowData.nodes)).toBe(true);
      expect(needsSessionVariableMigration(complexFlowData)).toBe(true);

      // Perform session variable migration first
      const sessionMigrated = migrateFlowDataForSessionVariables(complexFlowData);

      // Perform property migration
      const propertyMigration = migrateStatePropertiesToFlow(sessionMigrated.nodes);

      // Create final migrated flow
      const finalFlowData: FlowData = {
        ...sessionMigrated,
        nodes: propertyMigration.updatedNodes,
        flowProperties: propertyMigration.flowProperties
      };

      // Validate final result
      const validation = validateCompleteFlowData(finalFlowData);

      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);

      // Verify property migration results
      expect(finalFlowData.flowProperties).toHaveLength(3); // userName, userAge, welcomeMsg
      expect(finalFlowData.nodes[0].propertyOverrides).toHaveLength(2);
      expect(finalFlowData.nodes[1].propertyOverrides).toHaveLength(2);
      expect(finalFlowData.nodes[0].properties).toBeUndefined();
      expect(finalFlowData.nodes[0].propertyValues).toBeUndefined();

      // Verify session variable migration results
      expect(finalFlowData.sessionVariables).toHaveLength(2);
      expect(finalFlowData.sessionVariables[0].createdAt).toBeInstanceOf(Date);
      expect(finalFlowData.sessionVariables[0].updatedAt).toBeInstanceOf(Date);
      expect(finalFlowData.sessionVariables[1].createdAt).toBeInstanceOf(Date);
      expect(finalFlowData.sessionVariables[1].updatedAt).toBeInstanceOf(Date);

      // Verify no further migration is needed
      expect(needsMigration(finalFlowData.nodes)).toBe(false);
      expect(needsSessionVariableMigration(finalFlowData)).toBe(false);
    });

    it('should handle edge cases in session variable migration', () => {
      const edgeCaseFlowData = {
        id: 'edge-case-flow',
        name: 'Edge Case Flow',
        nodes: [],
        edges: [],
        flowProperties: [],
        sessionVariables: [
          {
            id: 'var1',
            name: 'validVar',
            type: 'String',
            scope: 'Local',
            value: 'test',
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            id: 'var2',
            name: 'invalidTypeVar',
            type: 'InvalidType',
            scope: 'Local',
            value: 'test',
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            id: 'var3',
            name: 'invalidScopeVar',
            type: 'String',
            scope: 'InvalidScope',
            value: 'test',
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            id: 'var4',
            name: 'duplicateName',
            type: 'String',
            scope: 'Local',
            value: 'test1',
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            id: 'var5',
            name: 'duplicateName', // Duplicate name
            type: 'Integer',
            scope: 'Global',
            value: '42',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ]
      };

      const validation = validateCompleteFlowData(edgeCaseFlowData);

      expect(validation.isValid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
      expect(validation.errors.some(e => e.includes('Invalid type "InvalidType"'))).toBe(true);
      expect(validation.errors.some(e => e.includes('Invalid scope "InvalidScope"'))).toBe(true);
      expect(validation.errors.some(e => e.includes('Duplicate session variable name: "duplicateName"'))).toBe(true);
    });

    it('should preserve all flow metadata during migration', () => {
      const originalFlow = {
        id: 'preserve-test',
        name: 'Preservation Test Flow',
        nodes: [
          {
            id: 'test-node',
            type: 'ask',
            name: 'Test Node',
            description: 'A test node',
            x: 150,
            y: 200,
            selected: true,
            transitions: [
              { id: 'trans1', label: 'Yes', type: 'Always', targetNodeId: 'next-node' }
            ],
            managementInfo: [
              { id: 'mi1', condition: 'test', event: 'EVENT1', eventData: 'data1' }
            ],
            prompts: [
              { id: 'prompt1', promptGroup: 'Audio-Initial', condition: '', prompt: 'Hello' }
            ],
            propertyOverrides: [],
            properties: [
              { id: 'prop1', name: 'testProp', type: 'String' }
            ] as PropertyRow[],
            propertyValues: [
              { id: 'val1', propertyName: 'testProp', value: 'testValue' }
            ] as PropertyValueRow[]
          }
        ],
        edges: [
          {
            id: 'edge1',
            from: 'test-node',
            to: 'next-node',
            transitionId: 'trans1',
            waypoints: [{ id: 'wp1', x: 200, y: 150 }],
            toAnchor: 'top'
          }
        ],
        flowProperties: [],
        sessionVariables: [
          {
            id: 'session1',
            name: 'testSession',
            type: 'String',
            scope: 'Local',
            value: 'sessionValue',
            description: 'Test session variable'
            // Missing dates
          }
        ]
      };

      // Perform complete migration
      const sessionMigrated = migrateFlowDataForSessionVariables(originalFlow);
      const propertyMigration = migrateStatePropertiesToFlow(sessionMigrated.nodes);
      
      const finalFlow: FlowData = {
        ...sessionMigrated,
        nodes: propertyMigration.updatedNodes,
        flowProperties: propertyMigration.flowProperties
      };

      // Verify all metadata is preserved
      expect(finalFlow.id).toBe(originalFlow.id);
      expect(finalFlow.name).toBe(originalFlow.name);
      expect(finalFlow.edges).toEqual(originalFlow.edges);

      const migratedNode = finalFlow.nodes[0];
      expect(migratedNode.id).toBe(originalFlow.nodes[0].id);
      expect(migratedNode.type).toBe(originalFlow.nodes[0].type);
      expect(migratedNode.name).toBe(originalFlow.nodes[0].name);
      expect(migratedNode.description).toBe(originalFlow.nodes[0].description);
      expect(migratedNode.x).toBe(originalFlow.nodes[0].x);
      expect(migratedNode.y).toBe(originalFlow.nodes[0].y);
      expect(migratedNode.selected).toBe(originalFlow.nodes[0].selected);
      expect(migratedNode.transitions).toEqual(originalFlow.nodes[0].transitions);
      expect(migratedNode.managementInfo).toEqual(originalFlow.nodes[0].managementInfo);
      expect(migratedNode.prompts).toEqual(originalFlow.nodes[0].prompts);

      // Verify session variable metadata is preserved
      const migratedSessionVar = finalFlow.sessionVariables[0];
      expect(migratedSessionVar.id).toBe(originalFlow.sessionVariables[0].id);
      expect(migratedSessionVar.name).toBe(originalFlow.sessionVariables[0].name);
      expect(migratedSessionVar.type).toBe(originalFlow.sessionVariables[0].type);
      expect(migratedSessionVar.scope).toBe(originalFlow.sessionVariables[0].scope);
      expect(migratedSessionVar.value).toBe(originalFlow.sessionVariables[0].value);
      expect(migratedSessionVar.description).toBe(originalFlow.sessionVariables[0].description);
      expect(migratedSessionVar.createdAt).toBeInstanceOf(Date);
      expect(migratedSessionVar.updatedAt).toBeInstanceOf(Date);
    });
  });
});