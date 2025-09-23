import { describe, it, expect, beforeEach } from 'vitest';
import type { FlowData, Node, FlowProperty, PropertyOverride, LegacyNode, SessionVariable } from './types';
import { migrateStatePropertiesToFlow, needsMigration, validateMigratedData } from './migration';
import { 
  serializeSessionVariableValue, 
  deserializeSessionVariableValue, 
  validateSessionVariable,
  createSessionVariable,
  updateSessionVariable
} from './persistence';

describe('Flow Persistence and Migration', () => {
  let sampleLegacyFlow: any;
  let sampleNewFlow: FlowData;

  beforeEach(() => {
    // Sample legacy flow data
    sampleLegacyFlow = {
      id: 'test-flow-1',
      name: 'Test Legacy Flow',
      nodes: [
        {
          id: 'node-1',
          type: 'ask',
          x: 100,
          y: 100,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          properties: [
            { id: 'prop-1', name: 'userName', type: 'String' },
            { id: 'prop-2', name: 'userAge', type: 'Integer' }
          ],
          propertyValues: [
            { id: 'val-1', propertyName: 'userName', value: 'John' },
            { id: 'val-2', propertyName: 'userAge', value: '25' }
          ]
        },
        {
          id: 'node-2',
          type: 'play',
          x: 200,
          y: 200,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          properties: [
            { id: 'prop-3', name: 'userName', type: 'String' }, // Duplicate property
            { id: 'prop-4', name: 'isActive', type: 'Boolean' }
          ],
          propertyValues: [
            { id: 'val-3', propertyName: 'userName', value: 'Jane' },
            { id: 'val-4', propertyName: 'isActive', value: 'true' }
          ]
        }
      ] as LegacyNode[],
      edges: [],
      flowProperties: []
    };

    // Sample new format flow data
    sampleNewFlow = {
      id: 'test-flow-2',
      name: 'Test New Flow',
      nodes: [
        {
          id: 'node-1',
          type: 'ask',
          x: 100,
          y: 100,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [
            { id: 'override-1', propertyId: 'flow-prop-1', value: 'John', isOverridden: true }
          ]
        }
      ],
      edges: [],
      flowProperties: [
        { id: 'flow-prop-1', name: 'userName', type: 'String', defaultValue: '', description: 'User name' }
      ]
    };
  });

  describe('Migration Detection', () => {
    it('should detect legacy flows that need migration', () => {
      expect(needsMigration(sampleLegacyFlow.nodes)).toBe(true);
    });

    it('should not detect new format flows as needing migration', () => {
      expect(needsMigration(sampleNewFlow.nodes)).toBe(false);
    });

    it('should detect flows with only properties but no values', () => {
      const nodesWithPropsOnly = [
        {
          id: 'node-1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          properties: [{ id: 'prop-1', name: 'test', type: 'String' }],
          propertyOverrides: []
        }
      ] as LegacyNode[];

      expect(needsMigration(nodesWithPropsOnly)).toBe(true);
    });

    it('should detect flows with only property values but no properties', () => {
      const nodesWithValuesOnly = [
        {
          id: 'node-1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          properties: [],
          propertyValues: [{ id: 'val-1', propertyName: 'test', value: 'value' }],
          propertyOverrides: []
        }
      ] as LegacyNode[];

      expect(needsMigration(nodesWithValuesOnly)).toBe(true);
    });
  });

  describe('Migration Process', () => {
    it('should migrate legacy properties to flow-level properties', () => {
      const result = migrateStatePropertiesToFlow(sampleLegacyFlow.nodes);

      expect(result.flowProperties).toHaveLength(3); // userName, userAge, isActive
      expect(result.flowProperties.map(p => p.name)).toEqual(
        expect.arrayContaining(['userName', 'userAge', 'isActive'])
      );
    });

    it('should create property overrides for non-default values', () => {
      const result = migrateStatePropertiesToFlow(sampleLegacyFlow.nodes);

      // Check that overrides were created
      expect(result.updatedNodes[0].propertyOverrides).toHaveLength(2); // userName and userAge
      expect(result.updatedNodes[1].propertyOverrides).toHaveLength(2); // userName and isActive
    });

    it('should remove legacy property structures', () => {
      const result = migrateStatePropertiesToFlow(sampleLegacyFlow.nodes);

      result.updatedNodes.forEach(node => {
        expect(node.properties).toBeUndefined();
        expect(node.propertyValues).toBeUndefined();
      });
    });

    it('should handle duplicate property names correctly', () => {
      const result = migrateStatePropertiesToFlow(sampleLegacyFlow.nodes);

      // Should only have one userName property in flow properties
      const userNameProps = result.flowProperties.filter(p => p.name === 'userName');
      expect(userNameProps).toHaveLength(1);
    });

    it('should provide migration report', () => {
      const result = migrateStatePropertiesToFlow(sampleLegacyFlow.nodes);

      expect(result.migrationReport.propertiesFound).toBe(4); // Total properties found
      expect(result.migrationReport.propertiesMigrated).toBe(3); // Unique properties created
      expect(result.migrationReport.overridesCreated).toBe(4); // Total overrides created
    });

    it('should handle empty nodes array', () => {
      const result = migrateStatePropertiesToFlow([]);

      expect(result.flowProperties).toHaveLength(0);
      expect(result.updatedNodes).toHaveLength(0);
      expect(result.migrationReport.propertiesFound).toBe(0);
    });

    it('should handle nodes without properties', () => {
      const nodesWithoutProps = [
        {
          id: 'node-1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: []
        }
      ] as LegacyNode[];

      const result = migrateStatePropertiesToFlow(nodesWithoutProps);

      expect(result.flowProperties).toHaveLength(0);
      expect(result.updatedNodes).toHaveLength(1);
      expect(result.updatedNodes[0].propertyOverrides).toHaveLength(0);
    });
  });

  describe('Data Validation', () => {
    it('should validate migrated data successfully', () => {
      const result = migrateStatePropertiesToFlow(sampleLegacyFlow.nodes);
      const validation = validateMigratedData(result.flowProperties, result.updatedNodes);

      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should detect invalid property references', () => {
      const invalidNodes: Node[] = [
        {
          id: 'node-1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [
            { id: 'override-1', propertyId: 'non-existent-prop', value: 'test', isOverridden: true }
          ]
        }
      ];

      const validation = validateMigratedData([], invalidNodes);

      expect(validation.isValid).toBe(false);
      expect(validation.errors.some(e => e.includes('non-existent property ID'))).toBe(true);
    });

    it('should detect duplicate property names', () => {
      const duplicateProps: FlowProperty[] = [
        { id: 'prop-1', name: 'test', type: 'String', defaultValue: '' },
        { id: 'prop-2', name: 'test', type: 'Integer', defaultValue: '0' }
      ];

      const validation = validateMigratedData(duplicateProps, []);

      expect(validation.isValid).toBe(false);
      expect(validation.errors.some(e => e.includes('Duplicate property name'))).toBe(true);
    });

    it('should detect invalid property values', () => {
      const props: FlowProperty[] = [
        { id: 'prop-1', name: 'age', type: 'Integer', defaultValue: '0' }
      ];

      const nodesWithInvalidValues: Node[] = [
        {
          id: 'node-1',
          type: 'ask',
          x: 0,
          y: 0,
          selected: false,
          transitions: [],
          managementInfo: [],
          prompts: [],
          propertyOverrides: [
            { id: 'override-1', propertyId: 'prop-1', value: 'not-a-number', isOverridden: true }
          ]
        }
      ];

      const validation = validateMigratedData(props, nodesWithInvalidValues);

      expect(validation.isValid).toBe(false);
      expect(validation.errors.some(e => e.includes('Invalid value'))).toBe(true);
    });
  });

  describe('Flow Data Structure', () => {
    it('should generate valid flow data structure', () => {
      const flowData: FlowData = {
        id: 'test-flow',
        name: 'Test Flow',
        nodes: sampleNewFlow.nodes,
        edges: sampleNewFlow.edges,
        flowProperties: sampleNewFlow.flowProperties
      };

      expect(flowData.id).toBe('test-flow');
      expect(flowData.name).toBe('Test Flow');
      expect(Array.isArray(flowData.nodes)).toBe(true);
      expect(Array.isArray(flowData.edges)).toBe(true);
      expect(Array.isArray(flowData.flowProperties)).toBe(true);
    });

    it('should serialize and deserialize flow data correctly', () => {
      const originalData = sampleNewFlow;
      const serialized = JSON.stringify(originalData);
      const deserialized = JSON.parse(serialized) as FlowData;

      expect(deserialized.id).toBe(originalData.id);
      expect(deserialized.name).toBe(originalData.name);
      expect(deserialized.nodes).toEqual(originalData.nodes);
      expect(deserialized.edges).toEqual(originalData.edges);
      expect(deserialized.flowProperties).toEqual(originalData.flowProperties);
    });
  });

  describe('Session Variable Serialization', () => {
    it('should serialize String values correctly', () => {
      expect(serializeSessionVariableValue('test', 'String')).toBe('test');
      expect(serializeSessionVariableValue(123, 'String')).toBe('123');
      expect(serializeSessionVariableValue(null, 'String')).toBe('');
    });

    it('should serialize Boolean values correctly', () => {
      expect(serializeSessionVariableValue(true, 'Boolean')).toBe('true');
      expect(serializeSessionVariableValue(false, 'Boolean')).toBe('false');
      expect(serializeSessionVariableValue('true', 'Boolean')).toBe('true');
      expect(serializeSessionVariableValue('', 'Boolean')).toBe('false');
    });

    it('should serialize Integer values correctly', () => {
      expect(serializeSessionVariableValue(42, 'Integer')).toBe('42');
      expect(serializeSessionVariableValue('42', 'Integer')).toBe('42');
      expect(serializeSessionVariableValue(42.7, 'Integer')).toBe('42');
      expect(serializeSessionVariableValue('invalid', 'Integer')).toBe('0');
    });

    it('should serialize Float values correctly', () => {
      expect(serializeSessionVariableValue(42.5, 'Float')).toBe('42.5');
      expect(serializeSessionVariableValue('42.5', 'Float')).toBe('42.5');
      expect(serializeSessionVariableValue(42, 'Float')).toBe('42');
      expect(serializeSessionVariableValue('invalid', 'Float')).toBe('0');
    });

    it('should serialize Map values correctly', () => {
      const mapValue = { key1: 'value1', key2: 'value2' };
      expect(serializeSessionVariableValue(mapValue, 'Map')).toBe(JSON.stringify(mapValue));
      expect(serializeSessionVariableValue(null, 'Map')).toBe('{}');
      expect(serializeSessionVariableValue('string', 'Map')).toBe('{}');
    });

    it('should serialize Object values correctly', () => {
      const objValue = { nested: { data: true }, array: [1, 2, 3] };
      expect(serializeSessionVariableValue(objValue, 'Object')).toBe(JSON.stringify(objValue));
      expect(serializeSessionVariableValue(null, 'Object')).toBe('{}');
      expect(serializeSessionVariableValue('string', 'Object')).toBe('{}');
    });
  });

  describe('Session Variable Deserialization', () => {
    it('should deserialize String values correctly', () => {
      expect(deserializeSessionVariableValue('test', 'String')).toBe('test');
      expect(deserializeSessionVariableValue('', 'String')).toBe('');
    });

    it('should deserialize Boolean values correctly', () => {
      expect(deserializeSessionVariableValue('true', 'Boolean')).toBe(true);
      expect(deserializeSessionVariableValue('false', 'Boolean')).toBe(false);
      expect(deserializeSessionVariableValue('TRUE', 'Boolean')).toBe(true);
      expect(deserializeSessionVariableValue('', 'Boolean')).toBe(false);
    });

    it('should deserialize Integer values correctly', () => {
      expect(deserializeSessionVariableValue('42', 'Integer')).toBe(42);
      expect(deserializeSessionVariableValue('42.7', 'Integer')).toBe(42);
      expect(deserializeSessionVariableValue('invalid', 'Integer')).toBe(0);
      expect(deserializeSessionVariableValue('', 'Integer')).toBe(0);
    });

    it('should deserialize Float values correctly', () => {
      expect(deserializeSessionVariableValue('42.5', 'Float')).toBe(42.5);
      expect(deserializeSessionVariableValue('42', 'Float')).toBe(42);
      expect(deserializeSessionVariableValue('invalid', 'Float')).toBe(0);
      expect(deserializeSessionVariableValue('', 'Float')).toBe(0);
    });

    it('should deserialize Map values correctly', () => {
      const mapValue = { key1: 'value1', key2: 'value2' };
      expect(deserializeSessionVariableValue(JSON.stringify(mapValue), 'Map')).toEqual(mapValue);
      expect(deserializeSessionVariableValue('invalid json', 'Map')).toEqual({});
      expect(deserializeSessionVariableValue('', 'Map')).toEqual({});
    });

    it('should deserialize Object values correctly', () => {
      const objValue = { nested: { data: true }, array: [1, 2, 3] };
      expect(deserializeSessionVariableValue(JSON.stringify(objValue), 'Object')).toEqual(objValue);
      expect(deserializeSessionVariableValue('invalid json', 'Object')).toEqual({});
      expect(deserializeSessionVariableValue('', 'Object')).toEqual({});
    });
  });

  describe('Session Variable Validation', () => {
    it('should validate valid session variables', () => {
      const validVariable: SessionVariable = {
        id: 'test-1',
        name: 'testVar',
        type: 'String',
        scope: 'Local',
        value: 'test value',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const validation = validateSessionVariable(validVariable);
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should detect empty variable names', () => {
      const invalidVariable: SessionVariable = {
        id: 'test-1',
        name: '',
        type: 'String',
        scope: 'Local',
        value: 'test',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const validation = validateSessionVariable(invalidVariable);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.some(e => e.includes('name cannot be empty'))).toBe(true);
    });

    it('should detect invalid variable types', () => {
      const invalidVariable: SessionVariable = {
        id: 'test-1',
        name: 'testVar',
        type: 'InvalidType' as any,
        scope: 'Local',
        value: 'test',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const validation = validateSessionVariable(invalidVariable);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.some(e => e.includes('Invalid session variable type'))).toBe(true);
    });

    it('should detect invalid variable scopes', () => {
      const invalidVariable: SessionVariable = {
        id: 'test-1',
        name: 'testVar',
        type: 'String',
        scope: 'InvalidScope' as any,
        value: 'test',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const validation = validateSessionVariable(invalidVariable);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.some(e => e.includes('Invalid session variable scope'))).toBe(true);
    });

    it('should validate Integer values', () => {
      const validIntVariable: SessionVariable = {
        id: 'test-1',
        name: 'testVar',
        type: 'Integer',
        scope: 'Local',
        value: '42',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const invalidIntVariable: SessionVariable = {
        ...validIntVariable,
        value: 'not-a-number'
      };

      expect(validateSessionVariable(validIntVariable).isValid).toBe(true);
      expect(validateSessionVariable(invalidIntVariable).isValid).toBe(false);
    });

    it('should validate Float values', () => {
      const validFloatVariable: SessionVariable = {
        id: 'test-1',
        name: 'testVar',
        type: 'Float',
        scope: 'Local',
        value: '42.5',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const invalidFloatVariable: SessionVariable = {
        ...validFloatVariable,
        value: 'not-a-number'
      };

      expect(validateSessionVariable(validFloatVariable).isValid).toBe(true);
      expect(validateSessionVariable(invalidFloatVariable).isValid).toBe(false);
    });

    it('should validate Boolean values', () => {
      const validBoolVariable: SessionVariable = {
        id: 'test-1',
        name: 'testVar',
        type: 'Boolean',
        scope: 'Local',
        value: 'true',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const invalidBoolVariable: SessionVariable = {
        ...validBoolVariable,
        value: 'maybe'
      };

      expect(validateSessionVariable(validBoolVariable).isValid).toBe(true);
      expect(validateSessionVariable(invalidBoolVariable).isValid).toBe(false);
    });

    it('should validate Map values', () => {
      const validMapVariable: SessionVariable = {
        id: 'test-1',
        name: 'testVar',
        type: 'Map',
        scope: 'Local',
        value: JSON.stringify({ key: 'value' }),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const invalidMapVariable: SessionVariable = {
        ...validMapVariable,
        value: JSON.stringify([1, 2, 3]) // Array instead of object
      };

      expect(validateSessionVariable(validMapVariable).isValid).toBe(true);
      expect(validateSessionVariable(invalidMapVariable).isValid).toBe(false);
    });
  });

  describe('Session Variable CRUD Operations', () => {
    it('should create session variables with correct defaults', () => {
      const variable = createSessionVariable('testVar');

      expect(variable.id).toBeTruthy();
      expect(variable.name).toBe('testVar');
      expect(variable.type).toBe('String');
      expect(variable.scope).toBe('Local');
      expect(variable.value).toBe('');
      expect(variable.createdAt).toBeInstanceOf(Date);
      expect(variable.updatedAt).toBeInstanceOf(Date);
    });

    it('should create session variables with custom type and scope', () => {
      const variable = createSessionVariable('testVar', 'Integer', 'Global');

      expect(variable.type).toBe('Integer');
      expect(variable.scope).toBe('Global');
      expect(variable.value).toBe('0');
    });

    it('should update session variables correctly', () => {
      const original = createSessionVariable('testVar', 'String', 'Local');
      
      // Add a small delay to ensure different timestamps
      const updated = updateSessionVariable(original, {
        name: 'updatedVar',
        value: 'new value'
      });

      expect(updated.name).toBe('updatedVar');
      expect(updated.value).toBe('new value');
      expect(updated.type).toBe(original.type);
      expect(updated.scope).toBe(original.scope);
      expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(original.updatedAt.getTime());
    });

    it('should handle type changes during updates', () => {
      const stringVar = createSessionVariable('testVar', 'String', 'Local');
      stringVar.value = '42';

      const intVar = updateSessionVariable(stringVar, { type: 'Integer' });

      expect(intVar.type).toBe('Integer');
      expect(intVar.value).toBe('42'); // Should be re-serialized as Integer
    });
  });
});