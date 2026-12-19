export interface AnalyteGroup<T> {
  testName: string;
  items: Array<{ item: T; flatIdx: number }>;
}

/**
 * Group analytes by their parent test name, matching the PHR report view
 * grouping behavior (only showing test group headers when 2+ named tests exist).
 */
export function groupAnalytesByTest<T extends { test_name?: string | null }>(
  analytes: T[],
): { groups: AnalyteGroup<T>[]; showTestGroups: boolean } {
  const grouped: AnalyteGroup<T>[] = [];
  const groupIndexMap = new Map<string, number>();

  analytes.forEach((item, flatIdx) => {
    const key = (item.test_name || '').trim() || 'Other Parameters';
    const existingIdx = groupIndexMap.get(key);
    if (existingIdx === undefined) {
      groupIndexMap.set(key, grouped.length);
      grouped.push({ testName: key, items: [{ item, flatIdx }] });
    } else {
      grouped[existingIdx].items.push({ item, flatIdx });
    }
  });

  const namedGroupCount = grouped.filter((g) => g.testName !== 'Other Parameters').length;
  const showTestGroups = namedGroupCount >= 2;

  return {
    groups: showTestGroups
      ? grouped
      : [{ testName: '', items: analytes.map((item, flatIdx) => ({ item, flatIdx })) }],
    showTestGroups,
  };
}
