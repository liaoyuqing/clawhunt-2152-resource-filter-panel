import type { FacetOption } from '../../types/filter';

interface ViewOption extends FacetOption {
  checked: boolean;
}

interface TagPickerData {
  viewOptions: ViewOption[];
}

interface TagPickerCtx {
  data: TagPickerData;
  properties: {
    options: FacetOption[];
    value: string[];
    mode: string;
    limit: number;
    groupKey: string;
  };
  setData(patch: Partial<TagPickerData>): void;
  triggerEvent(name: string, detail: Record<string, unknown>): void;
}

function decorate(options: FacetOption[], value: string[]): ViewOption[] {
  return options.map(function (option) {
    return {
      value: option.value,
      label: option.label,
      count: option.count,
      disabled: option.disabled,
      district: option.district,
      checked: value.indexOf(option.value) >= 0,
    };
  });
}

function sync(ctx: TagPickerCtx): void {
  const options = ctx.properties.options || [];
  const value = ctx.properties.value || [];
  ctx.setData({ viewOptions: decorate(options, value) });
}

Component({
  options: { styleIsolation: 'apply-shared' },
  properties: {
    options: { type: Array, value: [] },
    value: { type: Array, value: [] },
    mode: { type: String, value: 'multiple' },
    limit: { type: Number, value: 0 },
    groupKey: { type: String, value: '' },
  },
  data: { viewOptions: [] },
  observers: {
    'options, value': function (this: TagPickerCtx) {
      sync(this);
    },
  },
  lifetimes: {
    attached: function (this: TagPickerCtx) {
      sync(this);
    },
  },
  methods: {
    onTap: function (this: TagPickerCtx, event: { currentTarget: { dataset: { value?: string } } }) {
      const value = event.currentTarget.dataset.value || '';
      const options = this.data.viewOptions;
      const option = options.filter(function (item) { return item.value === value; })[0];
      if (!option || !value) return;
      if (option.disabled) {
        this.triggerEvent('blocked', { group: this.properties.groupKey, value: value, reason: 'disabled' });
        return;
      }
      const current = this.properties.value || [];
      const already = current.indexOf(value) >= 0;
      let next: string[] = [];
      if (this.properties.mode === 'single') {
        next = already ? [] : [value];
      } else if (already) {
        next = current.filter(function (item) { return item !== value; });
      } else if (this.properties.limit > 0 && current.length >= this.properties.limit) {
        this.triggerEvent('blocked', {
          group: this.properties.groupKey,
          value: value,
          reason: 'limit',
          limit: this.properties.limit,
        });
        return;
      } else {
        next = current.concat([value]);
      }
      this.setData({ viewOptions: decorate(this.properties.options || [], next) });
      this.triggerEvent('change', {
        group: this.properties.groupKey,
        value: value,
        selected: next,
        mode: this.properties.mode,
      });
    },
  },
});
