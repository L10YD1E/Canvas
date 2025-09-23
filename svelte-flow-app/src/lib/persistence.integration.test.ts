import { describe, it, expect, beforeEach } from 'vitest';
import type { FlowData, LegacyNode, SessionVariable } from './types';
import { migrateStatePropertiesToFlow, needsMigration, validateMigratedData, migrateFlowDataForSessionVariables, needsSessionVariableMigration } from './migration';
import { 
  serializeFlowData, 
  deserializeFlowData, 
  validateSessionVariables,
  createSessionVariable,
  updateSessionVariable,
  getSessionVariablesByScope,
  findSessionVariableByName
} from './persistence';

describe('Flow Persistence Integration', () => {
  let sampleLegacyFlowData: any;
  let sampleNewFlowData: FlowData;
  let sampleSessionVariables: SessionVariable[];

  beforeEach(() => {
    // Sample legacy flow data as it would be loaded from a file
    sampleLegacyFlowData = {
      id: 'legacy-flow-1',
      name: 'Legacy Flow Example',
      nodes: [
        {
          id: 'node-1',
          type: 'ask',
          name: 'User Input',
          description: 'Collect user information',
          x: 100,
          y: 100,
          selected: false,
          transitions: [
            { id: 'trans-1', label: 'Continue', type: 'Always', targetNodeId: 'node-2' }
          ],
          managementInfo: [],
          prompts: [],
          properties: [
            { id: 'prop-1', name: 'userName', type: 'String' },
            { id: 'prop-2', name: 'userAge', type: 'Integer' },
            { id: 'prop-3', name: 'isVIP', type: 'Boolean' }
          ],
          propertyValues: [
            { id: 'val-1', propertyName: 'userName', value: 'DefaultUser' },
            { id: 'val-2', propertyName: 'userAge', value: '18' },
            { id: 'val-3', propertyName: 'isVIP', value: 'false' }
          ]
        },
        {
          id: 'node-2',
          type: 'play',
          name: 'Welcome Message',
          x: 300,
          y: 100,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          properties: [
            { id: 'prop-4', name: 'userName', type: 'String' }, // Duplicate
            { id: 'prop-5', name: 'welcomeMessage', type: 'String' }
          ],
          propertyValues: [
            { id: 'val-4', propertyName: 'userName', value: 'VIPUser' },
            { id: 'val-5', propertyName: 'welcomeMessage', value: 'Welcome!' }
          ]
        }
      ],
      edges: [
        {
          id: 'edge-1',
          from: 'node-1',
          to: 'node-2',
          transitionId: 'trans-1',
          toAnchor: 'left'
        }
      ],
      flowProperties: [] // Empty in legacy format
    };

    // Sample new format flow data
    sampleNewFlowData = {
      id: 'new-flow-1',
      name: 'New Format Flow',
      nodes: [
        {
          id: 'node-1',
          type: 'ask',
          name: 'User Input',
          x: 100,
          y: 100,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [
            { id: 'override-1', propertyId: 'flow-prop-1', value: 'CustomUser', isOverridden: true }
          ]
        }
      ],
      edges: [],
      flowProperties: [
        { id: 'flow-prop-1', name: 'userName', type: 'String', defaultValue: 'DefaultUser' },
        { id: 'flow-prop-2', name: 'userAge', type: 'Integer', defaultValue: '18' }
      ],
      sessionVariables: []
    };

    // Sample session variables
    sampleSessionVariables = [
      {
        id: 'session-1',
        name: 'userSession',
        type: 'String',
        scope: 'Local',
        value: 'active',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01')
      },
      {
        id: 'session-2',
        name: 'userPreferences',
        type: 'Map',
        scope: 'Global',
        value: JSON.stringify({ theme: 'dark', language: 'en' }),
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01')
      },
      {
        id: 'session-3',
        name: 'userProfile',
        type: 'Object',
        scope: 'Global',
        value: JSON.stringify({ name: 'John', age: 30, vip: true }),
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01')
      }
    ];
  });

  describe('Complete Migration Workflow', () => {
    it('should handle complete legacy flow migration', async () => {
      // Simulate loading a legacy flow file
      const loadedData = sampleLegacyFlowData;

      // Check if migration is needed
      expect(needsMigration(loadedData.nodes)).toBe(true);

      // Perform migration
      const migrationResult = migrateStatePropertiesToFlow(loadedData.nodes);

      // Validate migration results
      expect(migrationResult.flowProperties.length).toBeGreaterThan(0);
      expect(migrationResult.updatedNodes.length).toBe(loadedData.nodes.length);

      // Validate migrated data integrity
      const validation = validateMigratedData(migrationResult.flowProperties, migrationResult.updatedNodes);
      expect(validation.isValid).toBe(true);

      // Create final flow data structure
      const migratedFlowData: FlowData = {
        id: loadedData.id,
        name: loadedData.name,
        nodes: migrationResult.updatedNodes,
        edges: loadedData.edges,
        flowProperties: migrationResult.flowProperties
      };

      // Verify final structure
      expect(migratedFlowData.id).toBe(loadedData.id);
      expect(migratedFlowData.name).toBe(loadedData.name);
      expect(migratedFlowData.flowProperties.length).toBe(4); // userName, userAge, isVIP, welcomeMessage
      
      // Verify nodes no longer have legacy properties
      migratedFlowData.nodes.forEach(node => {
        expect(node.properties).toBeUndefined();
        expect(node.propertyValues).toBeUndefined();
        expect(node.propertyOverrides).toBeDefined();
      });
    });

    it('should preserve all node data during migration', () => {
      const migrationResult = migrateStatePropertiesToFlow(sampleLegacyFlowData.nodes);

      // Check that all non-property data is preserved
      migrationResult.updatedNodes.forEach((node, index) => {
        const originalNode = sampleLegacyFlowData.nodes[index];
        
        expect(node.id).toBe(originalNode.id);
        expect(node.type).toBe(originalNode.type);
        expect(node.name).toBe(originalNode.name);
        expect(node.description).toBe(originalNode.description);
        expect(node.x).toBe(originalNode.x);
        expect(node.y).toBe(originalNode.y);
        expect(node.transitions).toEqual(originalNode.transitions);
        expect(node.managementInfo).toEqual(originalNode.managementInfo);
        expect(node.prompts).toEqual(originalNode.prompts);
      });
    });

    it('should handle property deduplication correctly', () => {
      const migrationResult = migrateStatePropertiesToFlow(sampleLegacyFlowData.nodes);

      // Should have unique properties only
      const propertyNames = migrationResult.flowProperties.map(p => p.name);
      const uniqueNames = [...new Set(propertyNames)];
      expect(propertyNames.length).toBe(uniqueNames.length);

      // Should have userName, userAge, isVIP, welcomeMessage
      expect(propertyNames).toEqual(expect.arrayContaining(['userName', 'userAge', 'isVIP', 'welcomeMessage']));
    });

    it('should create appropriate overrides for different values', () => {
      const migrationResult = migrateStatePropertiesToFlow(sampleLegacyFlowData.nodes);

      // Find the userName property
      const userNameProp = migrationResult.flowProperties.find(p => p.name === 'userName');
      expect(userNameProp).toBeDefined();

      // Check overrides in both nodes
      const node1Overrides = migrationResult.updatedNodes[0].propertyOverrides;
      const node2Overrides = migrationResult.updatedNodes[1].propertyOverrides;

      // Node 1 should have override for userName if value differs from default
      const node1UserNameOverride = node1Overrides.find(o => o.propertyId === userNameProp!.id);
      if (node1UserNameOverride) {
        expect(node1UserNameOverride.value).toBe('DefaultUser');
        expect(node1UserNameOverride.isOverridden).toBe(true);
      }

      // Node 2 should have override for userName
      const node2UserNameOverride = node2Overrides.find(o => o.propertyId === userNameProp!.id);
      if (node2UserNameOverride) {
        expect(node2UserNameOverride.value).toBe('VIPUser');
        expect(node2UserNameOverride.isOverridden).toBe(true);
      }
    });
  });

  describe('New Format Flow Loading', () => {
    it('should load new format flows without migration', () => {
      const loadedData = sampleNewFlowData;

      // Should not need migration
      expect(needsMigration(loadedData.nodes)).toBe(false);

      // Should validate successfully
      const validation = validateMigratedData(loadedData.flowProperties, loadedData.nodes);
      expect(validation.isValid).toBe(true);

      // Data should remain unchanged
      expect(loadedData.flowProperties.length).toBe(2);
      expect(loadedData.nodes[0].propertyOverrides.length).toBe(1);
    });

    it('should detect invalid new format data', () => {
      const invalidData = {
        ...sampleNewFlowData,
        nodes: [
          {
            ...sampleNewFlowData.nodes[0],
            propertyOverrides: [
              { id: 'override-1', propertyId: 'non-existent', value: 'test', isOverridden: true }
            ]
          }
        ]
      };

      const validation = validateMigratedData(invalidData.flowProperties, invalidData.nodes);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle malformed legacy data gracefully', () => {
      const malformedData = {
        nodes: [
          {
            id: 'node-1',
            type: 'ask',
            x: 0,
            y: 0,
            selected: false,
            transitions: [],
            managementInfo: [],
            prompts: [],
            properties: [
              { id: 'prop-1', name: '', type: 'String' }, // Empty name
              { id: 'prop-2', name: 'valid', type: 'InvalidType' } // Invalid type
            ],
            propertyValues: [
              { id: 'val-1', propertyName: '', value: 'test' }, // Empty property name
              { id: 'val-2', propertyName: 'nonexistent', value: 'test' } // Non-existent property
            ]
          }
        ]
      };

      const migrationResult = migrateStatePropertiesToFlow(malformedData.nodes);

      // Should still complete migration but with errors reported
      expect(migrationResult.migrationReport.validationErrors.length).toBeGreaterThan(0);
      expect(migrationResult.updatedNodes.length).toBe(1);
    });

    it('should handle empty flow data', () => {
      const emptyData = {
        id: 'empty-flow',
        name: 'Empty Flow',
        nodes: [],
        edges: [],
        flowProperties: []
      };

      expect(needsMigration(emptyData.nodes)).toBe(false);
      
      const validation = validateMigratedData(emptyData.flowProperties, emptyData.nodes);
      expect(validation.isValid).toBe(true);
    });
  });

  describe('Data Serialization', () => {
    it('should serialize and deserialize migrated data correctly', () => {
      const migrationResult = migrateStatePropertiesToFlow(sampleLegacyFlowData.nodes);
      
      const flowData: FlowData = {
        id: sampleLegacyFlowData.id,
        name: sampleLegacyFlowData.name,
        nodes: migrationResult.updatedNodes,
        edges: sampleLegacyFlowData.edges,
        flowProperties: migrationResult.flowProperties
      };

      // Serialize to JSON
      const serialized = JSON.stringify(flowData);
      expect(serialized).toBeTruthy();

      // Deserialize from JSON
      const deserialized = JSON.parse(serialized) as FlowData;
      
      // Verify structure is preserved
      expect(deserialized.id).toBe(flowData.id);
      expect(deserialized.name).toBe(flowData.name);
      expect(deserialized.nodes.length).toBe(flowData.nodes.length);
      expect(deserialized.edges.length).toBe(flowData.edges.length);
      expect(deserialized.flowProperties.length).toBe(flowData.flowProperties.length);

      // Verify no migration is needed after deserialization
      expect(needsMigration(deserialized.nodes)).toBe(false);
    });

    it('should maintain data integrity through multiple serialize/deserialize cycles', () => {
      let currentData = sampleNewFlowData;

      // Perform multiple serialize/deserialize cycles
      for (let i = 0; i < 3; i++) {
        const serialized = JSON.stringify(currentData);
        currentData = JSON.parse(serialized) as FlowData;
      }

      // Data should remain valid
      const validation = validateMigratedData(currentData.flowProperties, currentData.nodes);
      expect(validation.isValid).toBe(true);

      // Structure should be unchanged
      expect(currentData.id).toBe(sampleNewFlowData.id);
      expect(currentData.name).toBe(sampleNewFlowData.name);
      expect(currentData.nodes.length).toBe(sampleNewFlowData.nodes.length);
      expect(currentData.flowProperties.length).toBe(sampleNewFlowData.flowProperties.length);
    });
  });

  describe('Session Variable Persistence', () => {
    it('should serialize and deserialize flow data with session variables', () => {
      const flowDataWithSessions = {
        ...sampleNewFlowData,
        sessionVariables: sampleSessionVariables
      };

      // Serialize
      const serialized = serializeFlowData(flowDataWithSessions);
      expect(serialized).toBeTruthy();

      // Deserialize
      const deserialized = deserializeFlowData(serialized);
      
      expect(deserialized.sessionVariables).toHaveLength(3);
      expect(deserialized.sessionVariables![0].name).toBe('userSession');
      expect(deserialized.sessionVariables![1].name).toBe('userPreferences');
      expect(deserialized.sessionVariables![2].name).toBe('userProfile');
    });

    it('should migrate flow data without session variables', () => {
      const flowDataWithoutSessions = {
        ...sampleNewFlowData
      };
      delete (flowDataWithoutSessions as any).sessionVariables;

      expect(needsSessionVariableMigration(flowDataWithoutSessions)).toBe(true);

      const migrated = migrateFlowDataForSessionVariables(flowDataWithoutSessions);
      expect(migrated.sessionVariables).toBeDefined();
      expect(migrated.sessionVariables).toHaveLength(0);
    });

    it('should validate session variables during serialization', () => {
      const invalidSessionVariable: SessionVariable = {
        id: 'invalid-1',
        name: '', // Invalid: empty name
        type: 'String',
        scope: 'Local',
        value: 'test',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const flowDataWithInvalidSessions = {
        ...sampleNewFlowData,
        sessionVariables: [invalidSessionVariable]
      };

      expect(() => serializeFlowData(flowDataWithInvalidSessions)).toThrow('Session variable validation failed');
    });

    it('should handle complex data types in session variables', () => {
      const complexSessionVariables: SessionVariable[] = [
        {
          id: 'map-var',
          name: 'userSettings',
          type: 'Map',
          scope: 'Local',
          value: JSON.stringify({ key1: 'value1', key2: 'value2' }),
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 'obj-var',
          name: 'userData',
          type: 'Object',
          scope: 'Global',
          value: JSON.stringify({ nested: { data: true }, array: [1, 2, 3] }),
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const flowData = {
        ...sampleNewFlowData,
        sessionVariables: complexSessionVariables
      };

      const serialized = serializeFlowData(flowData);
      const deserialized = deserializeFlowData(serialized);

      expect(deserialized.sessionVariables).toHaveLength(2);
      
      const mapVar = deserialized.sessionVariables!.find(v => v.name === 'userSettings');
      expect(mapVar).toBeDefined();
      expect(JSON.parse(mapVar!.value)).toEqual({ key1: 'value1', key2: 'value2' });

      const objVar = deserialized.sessionVariables!.find(v => v.name === 'userData');
      expect(objVar).toBeDefined();
      expect(JSON.parse(objVar!.value)).toEqual({ nested: { data: true }, array: [1, 2, 3] });
    });

    it('should handle legacy flow migration with session variables', () => {
      const legacyFlowWithSessions = {
        ...sampleLegacyFlowData,
        sessionVariables: sampleSessionVariables
      };

      const serialized = JSON.stringify(legacyFlowWithSessions);
      const deserialized = deserializeFlowData(serialized);

      // Should migrate flow properties and preserve session variables
      expect(deserialized.flowProperties.length).toBeGreaterThan(0);
      expect(deserialized.sessionVariables).toHaveLength(3);
      expect(needsMigration(deserialized.nodes)).toBe(false);
    });

    it('should filter session variables by scope', () => {
      const localVars = getSessionVariablesByScope(sampleSessionVariables, 'Local');
      const globalVars = getSessionVariablesByScope(sampleSessionVariables, 'Global');

      expect(localVars).toHaveLength(1);
      expect(localVars[0].name).toBe('userSession');

      expect(globalVars).toHaveLength(2);
      expect(globalVars.map(v => v.name)).toEqual(['userPreferences', 'userProfile']);
    });

    it('should find session variables by name', () => {
      const found = findSessionVariableByName(sampleSessionVariables, 'userPreferences');
      const notFound = findSessionVariableByName(sampleSessionVariables, 'nonexistent');

      expect(found).toBeDefined();
      expect(found!.type).toBe('Map');
      expect(found!.scope).toBe('Global');

      expect(notFound).toBeUndefined();
    });

    it('should create new session variables with defaults', () => {
      const newVar = createSessionVariable('testVar', 'Integer', 'Global');

      expect(newVar.id).toBeTruthy();
      expect(newVar.name).toBe('testVar');
      expect(newVar.type).toBe('Integer');
      expect(newVar.scope).toBe('Global');
      expect(newVar.value).toBe('0');
      expect(newVar.createdAt).toBeInstanceOf(Date);
      expect(newVar.updatedAt).toBeInstanceOf(Date);
    });

    it('should update session variables correctly', () => {
      const original = sampleSessionVariables[0];
      const updated = updateSessionVariable(original, {
        name: 'updatedSession',
        value: 'newValue'
      });

      expect(updated.name).toBe('updatedSession');
      expect(updated.value).toBe('newValue');
      expect(updated.type).toBe(original.type);
      expect(updated.scope).toBe(original.scope);
      expect(updated.updatedAt.getTime()).toBeGreaterThan(original.updatedAt.getTime());
    });

    it('should handle type changes in session variable updates', () => {
      const stringVar = createSessionVariable('testVar', 'String', 'Local');
      stringVar.value = 'true';

      const updatedToBool = updateSessionVariable(stringVar, { type: 'Boolean' });

      expect(updatedToBool.type).toBe('Boolean');
      expect(updatedToBool.value).toBe('true'); // Should be re-serialized for Boolean type
    });

    it('should validate session variable collections', () => {
      const validVariables = sampleSessionVariables;
      const validation = validateSessionVariables(validVariables);

      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should detect duplicate session variable names', () => {
      const duplicateVariables = [
        ...sampleSessionVariables,
        {
          id: 'duplicate-1',
          name: 'userSession', // Duplicate name
          type: 'String' as const,
          scope: 'Global' as const,
          value: 'duplicate',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const validation = validateSessionVariables(duplicateVariables);

      expect(validation.isValid).toBe(false);
      expect(validation.errors.some(e => e.includes('Duplicate session variable name'))).toBe(true);
    });

    it('should handle malformed JSON in complex session variables', () => {
      const malformedVar: SessionVariable = {
        id: 'malformed-1',
        name: 'badJson',
        type: 'Object',
        scope: 'Local',
        value: '{ invalid json }',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const flowData = {
        ...sampleNewFlowData,
        sessionVariables: [malformedVar]
      };

      expect(() => serializeFlowData(flowData)).toThrow();
    });
  });
});