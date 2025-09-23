<script lang="ts">
  import type { ConditionExpression, ConditionType, FlowProperty, SessionVariable } from '../types';
  import { createEventDispatcher } from 'svelte';

  export let condition: string | ConditionExpression;
  export let flowProperties: FlowProperty[] = [];
  export let sessionVariables: SessionVariable[] = [];

  const dispatch = createEventDispatcher<{
    change: ConditionExpression;
  }>();

  // Convert legacy string condition to new format if needed
  $: normalizedCondition = typeof condition === 'string' 
    ? { type: condition.trim() === '' ? 'Always' : 'Conditional' as ConditionType }
    : condition;

  function updateCondition() {
    dispatch('change', normalizedCondition);
  }

  function handleConditionTypeChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    const newType = target.value as ConditionType;
    
    if (newType === 'Conditional' && !normalizedCondition.conditionalExpression) {
      // Create a new conditional expression when switching to conditional
      normalizedCondition.conditionalExpression = {
        id: `condition-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
        leftOperand: '',
        operator: 'equals',
        rightOperand: ''
      };
    } else if (newType !== 'Conditional') {
      // Remove conditional expression when switching away from conditional
      delete normalizedCondition.conditionalExpression;
    }
    
    normalizedCondition.type = newType;
    updateCondition();
  }

  function handleLeftOperandChange(event: Event) {
    const target = event.target as HTMLInputElement;
    if (normalizedCondition.conditionalExpression) {
      normalizedCondition.conditionalExpression.leftOperand = target.value;
      updateCondition();
    }
  }

  function handleOperatorChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    if (normalizedCondition.conditionalExpression) {
      normalizedCondition.conditionalExpression.operator = target.value as any;
      updateCondition();
    }
  }

  function handleRightOperandChange(event: Event) {
    const target = event.target as HTMLInputElement;
    if (normalizedCondition.conditionalExpression) {
      normalizedCondition.conditionalExpression.rightOperand = target.value;
      updateCondition();
    }
  }

  // Get available variables for operands
  $: availableVariables = [
    ...flowProperties.map(prop => ({ type: 'property', name: prop.name, label: `${prop.name}` })),
    ...sessionVariables.map(sv => ({ type: 'session', name: sv.name, label: `${sv.name}` }))
  ];

  const operators = [
    { value: 'equals', label: '=' },
    { value: 'not_equals', label: '≠' },
    { value: 'greater_than', label: '>' },
    { value: 'less_than', label: '<' },
    { value: 'greater_equal', label: '≥' },
    { value: 'less_equal', label: '≤' },
    { value: 'contains', label: '⊃' },
    { value: 'not_contains', label: '⊅' },
    { value: 'is_empty', label: '∅' },
    { value: 'is_not_empty', label: '≠∅' }
  ];

  // Check if operator requires right operand
  $: requiresRightOperand = normalizedCondition.conditionalExpression && 
    !['is_empty', 'is_not_empty'].includes(normalizedCondition.conditionalExpression.operator);
</script>

<div class="space-y-2">
  <!-- Condition Type -->
  <select
    bind:value={normalizedCondition.type}
    on:change={handleConditionTypeChange}
    class="w-full rounded border border-gray-300 px-2 py-1 text-xs"
  >
    <option value="Always">Always</option>
    <option value="Never">Never</option>
    <option value="Conditional">Conditional</option>
  </select>

  <!-- Conditional Expression (compact) -->
  {#if normalizedCondition.type === 'Conditional' && normalizedCondition.conditionalExpression}
    <div class="grid grid-cols-3 gap-1">
      <!-- Left Operand -->
      <input
        type="text"
        bind:value={normalizedCondition.conditionalExpression.leftOperand}
        on:input={handleLeftOperandChange}
        placeholder="Variable"
        list="variables-{normalizedCondition.conditionalExpression.id}"
        class="rounded border border-gray-300 px-1 py-1 text-xs"
      />
      <datalist id="variables-{normalizedCondition.conditionalExpression.id}">
        {#each availableVariables as variable}
          <option value={variable.name}>{variable.label}</option>
        {/each}
      </datalist>

      <!-- Operator -->
      <select
        bind:value={normalizedCondition.conditionalExpression.operator}
        on:change={handleOperatorChange}
        class="rounded border border-gray-300 px-1 py-1 text-xs"
      >
        {#each operators as operator}
          <option value={operator.value}>{operator.label}</option>
        {/each}
      </select>

      <!-- Right Operand -->
      {#if requiresRightOperand}
        <input
          type="text"
          bind:value={normalizedCondition.conditionalExpression.rightOperand}
          on:input={handleRightOperandChange}
          placeholder="Value"
          class="rounded border border-gray-300 px-1 py-1 text-xs"
        />
      {:else}
        <div class="text-xs text-gray-400 flex items-center justify-center">—</div>
      {/if}
    </div>
  {/if}
</div>