import type { IActionAbilityProps } from '../../../Interfaces';
import type { CardTypeFilterValue, DefaultCardTypeFilter, DefaultZoneFilter, ZoneFilterValue } from '../../../TargetInterfaces';
import type { ActionAbilityBase } from '../../ability/ActionAbility';
import type { Card, CardConstructor } from '../Card';
import { Contract } from '../../utils/Contract';
import { registerStateBase } from '../../GameObjectUtils';

export interface IActionAbilityRegistrar<T extends Card> {
    addActionAbility<TType extends CardTypeFilterValue = DefaultCardTypeFilter, TZone extends ZoneFilterValue = DefaultZoneFilter>(
        properties: IActionAbilityProps<T, TType, TZone>
    ): ActionAbilityBase;
    addGainedActionAbility(properties: IActionAbilityProps<T>): string;
}

export interface ICardWithActionAbilities<T extends Card> {
    addGainedActionAbility(properties: IActionAbilityProps<T>): string;
    removeGainedActionAbility(removeAbilityUuid: string): void;
    removePrintedActionAbility(abilityUuid: string): void;
}

/** Mixin function that adds the ability to register action abilities to a base card class. */
export function WithActionAbilities<TBaseClass extends CardConstructor>(BaseClass: TBaseClass) {
    @registerStateBase()
    class WithActionAbilities extends BaseClass {
        private addActionAbility(properties: IActionAbilityProps<this>): ActionAbilityBase {
            const ability = this.createActionAbility({ ...properties, printedAbility: true });
            this.actionAbilities = [...this.actionAbilities, ability];
            return ability;
        }

        public override canRegisterActionAbilities(): this is ICardWithActionAbilities<this> {
            return true;
        }

        protected override getAbilityRegistrar() {
            const registrar: IActionAbilityRegistrar<this> = {
                addActionAbility: (properties: IActionAbilityProps<this>) => this.addActionAbility(properties),
                addGainedActionAbility: (properties: IActionAbilityProps<this>) => this.addGainedActionAbility(properties)
            };

            return {
                ...super.getAbilityRegistrar(),
                ...registrar
            };
        }

        // ******************************************** ABILITY STATE MANAGEMENT ********************************************
        /**
             * Adds a dynamically gained action ability to the card. Used for "gain ability" effects.
             *
             * Duplicates of the same gained action from duplicates of the same source card can be added,
             * but only one will be presented to the user as an available action.
             *
             * @returns The uuid of the created action ability
        */
        public addGainedActionAbility(properties: IActionAbilityProps): string {
            const addedAbility = this.createActionAbility({ ...properties, printedAbility: false });
            this.actionAbilities = [...this.actionAbilities, addedAbility];

            return addedAbility.uuid;
        }

        /** Removes a dynamically gained action ability */
        public removeGainedActionAbility(removeAbilityUuid: string): void {
            this.removeActionAbility(removeAbilityUuid, false);
        }

        /** Removes a printed action ability */
        public removePrintedActionAbility(removeAbilityUuid: string): void {
            this.removeActionAbility(removeAbilityUuid, true);
        }

        private removeActionAbility(removeAbilityUuid: string, printedAbility: boolean): void {
            const updatedAbilityList = this.actionAbilities.filter((ability) => !(ability.uuid === removeAbilityUuid && ability.printedAbility === printedAbility));
            Contract.assertEqual(updatedAbilityList.length, this.actionAbilities.length - 1, `Expected to find one instance of gained action ability to remove but instead found ${this.actionAbilities.length - updatedAbilityList.length}`);

            this.actionAbilities = updatedAbilityList;
        }
    }

    return WithActionAbilities;
}
