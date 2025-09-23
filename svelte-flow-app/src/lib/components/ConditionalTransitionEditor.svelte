<script lang="ts">
  import type { ConditionalExpression, ConditionalOperator, FlowProperty, SessionVariable } from '../types';
  import { createEventDispatcher } from 'svelte';

  export let condition: ConditionalExpression;
  export let flowProperties: FlowProperty[] = [];
  export let sessionVariables: SessionVariable[] = [];

  const dispatch = createEventDispatcher<{
    change: ConditionalExpression;
  }>();

  const operators: { value: ConditionalOperator; label: string }[] = [
    { value: 'equals', label: 'equals' },
    { value: 'not_equals', label: 'does not equal' },
    { value: 'greater_than', label: 'is greater than' },
    { value: 'less_than', label: 'is less than' },
    { value: 'greater_equal', label: 'is greater than or equal to' },
    { value: 'less_equal', label: 'is less than or equal to' },
    { value: 'contains', label: 'contains' },
    { value: 'not_contains', label: 'does not contain' },
    { value: 'is_empty', label: 'is empty' },
    { value: 'is_not_empty', label: 'is not empty' }
  ];

  // Get available variables for operands
  $: availableVariables = [
    ...flowProperties.map(prop => ({ type: 'property', name: prop.name, label: `Property: ${prop.name}` })),
    ...sessionVariables.map(sv => ({ type: 'session', name: sv.name, label: `Session: ${sv.name}` }))
  ];

  function updateCondition() {
    dispatch('change', condition);
  }

  function handleLeftOperandChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    condition.leftOperand = target.value;
    updateCondition();
  }

  function handleOperatorChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    condition.operator = target.value as ConditionalOperator;
    updateCondition();
  }

  function handleRightOperandChange(event: Event) {
    const target = event.target as HTMLInputElement;
    condition.rightOperand = target.value;
    updateCondition();
  }

  // Check if operator requires right operand
  $: requiresRightOperand = !['is_empty', 'is_not_empty'].includes(condition.operator);
</script>

<div class="space-y-3 p-4 border border-gray-200 rounded-lg bg-gray-50">
  <div class="text-sm font-medium text-gray-700">Condition</div>
  
  <div class="grid grid-cols-1 gap-3">
    <!-- Left Operand -->
    <div>
      <label class="block text-xs font-medium text-gray-600 mb-1">Variable</label>
      <select
        bind:value={condition.leftOperand}
        on:change={handleLeftOperandChange}
        class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">Select variable...</option>
        {#each availableVariables as variable}
          <option value={variable.name}>{variable.label}</option>
        {/each}
      </select>
    </div>

    <!-- Operator -->
    <div>
      <label class="block text-xs font-medium text-gray-600 mb-1">Operator</label>
      <select
        bind:value={condition.operator}
        on:change={handleOperatorChange}
        class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {#each operators as operator}
          <option value={operator.value}>{operator.label}</option>
        {/each}
      </select>
    </div>

    <!-- Right Operand -->
    {#if requiresRightOperand}
      <div>
        <label class="block text-xs font-medium text-gray-600 mb-1">Value</label>
        <input
          type="text"
          bind:value={condition.rightOperand}
          on:input={handleRightOperandChange}
          placeholder="Enter value or variable name..."
          class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div class="mt-1 text-xs text-gray-500">
          Enter a literal value or reference another variable by name
        </div>
      </div>
    {/if}
  </div>

  <!-- Preview -->
  <div class="mt-3 p-2 bg-white border border-gray-200 rounded text-xs text-gray-600">
    <strong>Preview:</strong>
    {condition.leftOperand || '[variable]'} 
    {operators.find(op => op.value === condition.operator)?.label || condition.operator}
    {requiresRightOperand ? (condition.rightOperand || '[value]') : ''}
  </div>
</div>