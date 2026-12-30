export interface StateConfig<TContext> {
  onEnter?: (context: TContext) => void;
  onExit?: (context: TContext) => void;
  onUpdate?: (context: TContext, deltaMs: number) => void;
}

export class StateMachine<TState extends string, TContext> {
  private readonly states = new Map<TState, StateConfig<TContext>>();
  private current?: TState;

  constructor(private readonly context: TContext) {}

  addState(name: TState, config: StateConfig<TContext>): this {
    this.states.set(name, config);
    return this;
  }

  get state(): TState | undefined {
    return this.current;
  }

  transition(next: TState, force = false): void {
    if (!force && this.current === next) {
      return;
    }
    if (this.current !== undefined) {
      this.states.get(this.current)?.onExit?.(this.context);
    }
    this.current = next;
    this.states.get(next)?.onEnter?.(this.context);
  }

  update(deltaMs: number): void {
    if (this.current === undefined) {
      return;
    }
    this.states.get(this.current)?.onUpdate?.(this.context, deltaMs);
  }
}
