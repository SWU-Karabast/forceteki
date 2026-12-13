import type { Game } from './Game';
import type { Player } from './Player';
import type { Card } from './card/Card';
import type { IStep } from './gameSteps/IStep';
import type { IStatefulPromptResults } from './gameSteps/PromptInterfaces';

type StepFactory = () => IStep;
type StepItem = IStep | StepFactory;

export class GamePipeline {
    private pipeline: StepItem[] = [];
    private stepsQueuedDuringCurrentStep: StepItem[] = [];

    // TODO: consider adding a debug mode in which completed steps are stored for
    // easier diagnosis of pipeline execution

    public get length(): number {
        return this.pipeline.length;
    }

    public get currentStep() {
        return this.pipeline[this.pipeline.length - 1];
    }

    /** Every step now in the pipeline, including the steps of each step that has a pipeline of its own */
    public *allSteps(): Generator<IStep> {
        for (const item of [...this.pipeline, ...this.stepsQueuedDuringCurrentStep]) {
            if (typeof item === 'function') {
                continue;
            }

            yield item;

            if (item.pipeline) {
                yield* item.pipeline.allSteps();
            }
        }
    }

    public initialise(steps: StepItem[]): void {
        this.addStepsToPipeline(steps);
    }

    /**
     * Resolve all steps in the pipeline (including any new ones added during resolution)
     * @returns {boolean} True if the pipeline has completed, false if it has been paused with steps still queued
     */
    public continue(game: Game) {
        this.queueNewStepsIntoPipeline();

        while (this.pipeline.length > 0) {
            const currentStep = this.getCurrentStep();

            if (game.isDebugPipeline) {
                // Intended to be used when manually testing a single unit test.
                // Can be used to determine when a pipeline has an unexpected branch.
                console.log(currentStep.getDebugInfo());
            }

            // Explicitly check for a return of false - if no return values is
            // defined then just continue to the next step.
            if (currentStep.continue() === false) {
                if (this.stepsQueuedDuringCurrentStep.length === 0) {
                    return false;
                }
            } else {
                this.pipeline.pop();
            }

            this.queueNewStepsIntoPipeline();
        }
        return true;
    }

    /**
     * Queues a new step to be added to the pipeline after the current step is finished resolving or is paused.
     * The new step added here will be pushed to the front of the pipeline.
     */
    public queueStep(step: IStep) {
        if (this.pipeline.length === 0) {
            this.pipeline.push(step);
        } else {
            const currentStep = this.getCurrentStep();
            if (currentStep.queueStep) {
                currentStep.queueStep(step);
            } else {
                this.stepsQueuedDuringCurrentStep.push(step);
            }
        }
    }

    public cancelStep() {
        if (this.pipeline.length === 0) {
            return;
        }

        const step = this.getCurrentStep();

        if (step.cancelStep && step.isComplete) {
            step.cancelStep();
            if (!step.isComplete()) {
                return;
            }
        }

        this.pipeline.pop();
    }

    // HACK: This intended to be used by undo *only*.
    public clearSteps() {
        this.pipeline.length = 0;
    }

    public handleCardClicked(player: Player, card: Card) {
        if (this.pipeline.length > 0) {
            const step = this.getCurrentStep();
            if (step.onCardClicked(player, card) !== false) {
                return true;
            }
        }

        return false;
    }

    public handleMenuCommand(player: Player, arg: string, uuid: string, method: string) {
        if (this.pipeline.length === 0) {
            return false;
        }

        const step = this.getCurrentStep();
        return step.onMenuCommand(player, arg, uuid, method) !== false;
    }

    public handlePerCardMenuCommand(player: Player, arg: string, cardUuid: string, uuid: string, method: string) {
        if (this.pipeline.length === 0) {
            return false;
        }

        const step = this.getCurrentStep();
        return step.onPerCardMenuCommand(player, arg, cardUuid, uuid, method) !== false;
    }

    public handleStatefulPromptResults(player: Player, results: IStatefulPromptResults, uuid: string) {
        if (this.pipeline.length === 0) {
            return false;
        }

        const step = this.getCurrentStep();
        return step.onStatefulPromptResults(player, results, uuid) !== false;
    }

    public getDebugInfo() {
        return {
            pipeline: [...this.pipeline].reverse().map((step) => this.getDebugInfoForStep(step)),
            queue: this.stepsQueuedDuringCurrentStep.map((step) => this.getDebugInfoForStep(step))
        };
    }

    public getDebugInfoForStep(step: StepItem) {
        if (typeof step === 'function') {
            return step.toString();
        }

        const name = step.constructor.name;
        if (step.pipeline) {
            const result = {};
            result[name] = step.pipeline.getDebugInfo();
            return result;
        }

        if (step.getDebugInfo) {
            return step.getDebugInfo();
        }

        return name;
    }

    private getCurrentStep(): IStep {
        const step = this.pipeline[this.pipeline.length - 1];

        if (typeof step === 'function') {
            const createdStep = step();
            this.pipeline[this.pipeline.length - 1] = createdStep;
            return createdStep;
        }

        return step;
    }

    private queueNewStepsIntoPipeline() {
        this.addStepsToPipeline(this.stepsQueuedDuringCurrentStep);
        this.stepsQueuedDuringCurrentStep.length = 0;
    }

    private addStepsToPipeline(steps: StepItem[]) {
        // push the steps in reverse order so that the first step is at the end of the array
        for (let i = steps.length - 1; i >= 0; i--) {
            this.pipeline.push(steps[i]);
        }
    }
}