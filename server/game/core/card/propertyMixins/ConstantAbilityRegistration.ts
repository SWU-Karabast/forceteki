import type { DefaultConstantTargetCardTypeFilter, DefaultConstantTargetZoneFilter, IConstantAbilityProps } from '../../../Interfaces';
import type { CardTypeFilterValue } from '../../../TargetInterfaces';
import { WildcardZoneName, type ZoneFilter } from '../../Constants';
import type { IConstantAbility } from '../../ongoingEffect/IConstantAbility';
import type { Card, CardConstructor } from '../Card';
import { Contract } from '../../utils/Contract';
import type { ConstantAbility } from '../../ability/ConstantAbility';
import { registerStateBase } from '../../GameObjectUtils';

export interface IConstantAbilityRegistrar<T extends Card> {

    /**
     * A constant ability active in any zone that writes no target zone. Its targets can be in any zone too, since
     * `OngoingCardEffect` widens the target zone to match the source's, so its candidate is typed for any zone
     * rather than for the arenas, the default (Ewok Archers).
     */
    addConstantAbility<TType extends CardTypeFilterValue = DefaultConstantTargetCardTypeFilter>(
        properties: IConstantAbilityProps<T, TType, WildcardZoneName.Any> & { sourceZoneFilter: WildcardZoneName.Any; targetZoneFilter?: undefined }
    ): IConstantAbility;
    addConstantAbility<TType extends CardTypeFilterValue = DefaultConstantTargetCardTypeFilter, TZone extends ZoneFilter = DefaultConstantTargetZoneFilter>(
        properties: IConstantAbilityProps<T, TType, TZone>
    ): IConstantAbility;
    addGainedConstantAbility(properties: IConstantAbilityProps<T>): string;
}

export interface ICardWithConstantAbilities<T extends Card> {
    addGainedConstantAbility(properties: IConstantAbilityProps<T>): string;
    removeGainedConstantAbility(removeAbilityUuid: string): void;
    removePrintedConstantAbility(removeAbilityUuid: string): void;
}

/** Mixin function that adds the ability to register constant abilities to a base card class. */
export function WithConstantAbilities<TBaseClass extends CardConstructor>(BaseClass: TBaseClass) {
    @registerStateBase()
    class WithConstantAbilities extends BaseClass {
        private addConstantAbility(properties: IConstantAbilityProps<this>): ConstantAbility {
            const ability = this.createConstantAbility({ ...properties, printedAbility: true });
            // This check is necessary to make sure on-play cost-reduction effects are registered
            if (ability.sourceZoneFilter === WildcardZoneName.Any) {
                ability.registeredEffects = this.addEffectToEngine(ability.buildEffectFactoryProps());
            }
            this.constantAbilities = [...this.constantAbilities, ability];
            return ability;
        }

        public override canRegisterConstantAbilities(): this is ICardWithConstantAbilities<this> {
            return true;
        }

        protected override getAbilityRegistrar() {
            const registrar: IConstantAbilityRegistrar<this> = {
                addConstantAbility: (properties: IConstantAbilityProps<this>) => this.addConstantAbility(properties),
                addGainedConstantAbility: (properties: IConstantAbilityProps<this>) => this.addGainedConstantAbility(properties)
            };

            return {
                ...super.getAbilityRegistrar(),
                ...registrar
            };
        }

        // ******************************************** ABILITY STATE MANAGEMENT ********************************************
        /**
             * Adds a dynamically gained constant ability to the card and immediately registers its triggers. Used for "gain ability" effects.
             *
             * @returns The uuid of the created triggered ability
             */
        public addGainedConstantAbility(properties: IConstantAbilityProps<this>): string {
            const addedAbility = this.createConstantAbility({ ...properties, printedAbility: false });
            this.constantAbilities = [...this.constantAbilities, addedAbility];
            addedAbility.registeredEffects = this.addEffectToEngine(addedAbility.buildEffectFactoryProps());

            return addedAbility.uuid;
        }

        /** Removes a dynamically gained constant ability and unregisters its effects */
        public removeGainedConstantAbility(removeAbilityUuid: string): void {
            this.removeConstantAbility(removeAbilityUuid, false);
        }

        public removePrintedConstantAbility(removeAbilityUuid: string): void {
            this.removeConstantAbility(removeAbilityUuid, true);
        }

        private removeConstantAbility(removeAbilityUuid: string, printedAbility: boolean): void {
            let abilityToRemove: ConstantAbility = null;
            const remainingAbilities: ConstantAbility[] = [];

            for (const constantAbility of this.constantAbilities) {
                if (constantAbility.uuid === removeAbilityUuid && constantAbility.printedAbility === printedAbility) {
                    if (abilityToRemove) {
                        Contract.fail(`Expected to find one instance of gained ability '${abilityToRemove.abilityIdentifier}' on card ${this.internalName} to remove but instead found multiple`);
                    }

                    abilityToRemove = constantAbility;
                } else {
                    remainingAbilities.push(constantAbility);
                }
            }

            if (abilityToRemove == null) {
                Contract.fail(`Did not find any instance of target gained ability to remove on card ${this.internalName}`);
            }

            this.constantAbilities = remainingAbilities;

            this.removeEffectFromEngine(abilityToRemove.registeredEffects);
            abilityToRemove.registeredEffects = [];
        }
    }

    return WithConstantAbilities;
}
