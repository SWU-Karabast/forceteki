import { renderAbilityText } from '../../../scripts/cardData/abilityText';

describe('Card text from the official API', function () {
    const icon = (name: string) => `<i class="lexical-icon icon-${name}" data-icon="${name}">${name}</i>`;
    const richText = (content: string) => `<div class="payload-richtext">${content}</div>`;

    it('is one line per paragraph, list item and line break, without its styling or blank lines', function () {
        const html = richText(
            '<p><br /></p><p><strong>On Attack:</strong> Choose one:</p>' +
            '<ul class="list-bullet"><li class="" style="" value="1">Draw a <em>card</em>.</li><li class="" style="" value="2">Heal 1 damage.</li></ul>' +
            '<p>Raid 1<br />Grit</p>'
        );

        expect(renderAbilityText(html)).toBe('On Attack: Choose one:\nDraw a card.\nHeal 1 damage.\nRaid 1\nGrit');
    });

    it('has a word for each icon, separated from the words around it', function () {
        expect(renderAbilityText(richText(`<p><strong>Action [</strong>${icon('cost_1')}<strong>, </strong>${icon('exhaust')}<strong>]:</strong> Draw.</p>`)))
            .toBe('Action [1 resource, Exhaust]: Draw.');
        expect(renderAbilityText(richText(`<p><strong>Piloting [</strong>${icon('cost_2')}${icon('cunning')}${icon('heroism')}<strong>]</strong></p>`)))
            .toBe('Piloting [2 resources Cunning Heroism]');
        expect(renderAbilityText(richText(`<p>Play a${icon('villainy')}<em>unit</em> or a non-${icon('villainy')}event.</p>`)))
            .toBe('Play a Villainy unit or a non-Villainy event.');
    });

    it('has plain quotes and no HTML entities', function () {
        expect(renderAbilityText(richText('<p>This unit&#39;s text and that unit’s &quot;text&quot;</p>'))).toBe('This unit\'s text and that unit\'s "text"');
    });

    it('is null for a card without text', function () {
        expect(renderAbilityText('')).toBeNull();
        expect(renderAbilityText(richText(''))).toBeNull();
    });

    it('is refused when the API has changed, rather than written without its text', function () {
        expect(() => renderAbilityText(undefined)).toThrowError(/the official API has changed/);
        expect(() => renderAbilityText(richText('<table>Sentinel</table>'))).toThrowError(/a tag that abilityText.ts does not know: <table>/);
        expect(() => renderAbilityText(richText('<p>2 &times; 3</p>'))).toThrowError(/an HTML entity that abilityText.ts does not know: &times;/);
    });
});
