import { describe, it, expect } from 'vitest';
import { migrateStatePropertiesToFlow, needsMigration, validateMigratedData } from './migration';
import type { Node, PropertyRow, PropertyValueRow } from './types';

describe('Migration Integration Tests', () => {
  it('should handle a complete flow migration scenario', () => {
    // Simulate a real flow with multiple nodes and complex property relationships
    const nodes: Node[] = [
      {
        id: 'ask-node-1',
        type: 'ask',
        name: 'User Input',
        description: 'Collect user information',
        x: 100,
        y: 100,
        selected: false,
        transitions: [
          { id: 'trans-1', label: 'Continue', targetNodeId: 'play-node-1' }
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
          { id: 'trans-2', label: 'Next', targetNodeId: 'decision-node-1' }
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
          { id: 'trans-3', label: 'Adult', targetNodeId: undefined },
          { id: 'trans-4', label: 'Minor', targetNodeId: undefined }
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
        { id: 'trans-1', label: 'Yes', targetNodeId: 'next-node' },
        { id: 'trans-2', label: 'No', targetNodeId: undefined }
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
});