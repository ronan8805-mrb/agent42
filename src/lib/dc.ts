import { useState } from "react";

/**
 * Tiny runtime for views generated from the ANSR design templates (design/*.html).
 * A template's logic is a class with `state`, `setState` and `renderVals()`;
 * `useDC` runs it as a React hook and returns the values the view renders.
 */
export class DCLogic<P = Record<string, unknown>, S = Record<string, any>> {
  props: P;
  state: S = {} as S;
  constructor(props: P) {
    this.props = props;
  }
  setState(_patch: Partial<S>) {
    /* replaced by useDC */
  }
  renderVals(): Record<string, any> {
    return {};
  }
}

type LogicClass<P> = new (props: P) => DCLogic<P>;

export function useDC<P>(Logic: LogicClass<P>, props: P): Record<string, any> {
  const [state, setState] = useState(() => new Logic(props).state);
  const inst = new Logic(props);
  inst.state = state;
  inst.setState = (patch) => setState((s) => ({ ...s, ...patch }));
  return inst.renderVals();
}
