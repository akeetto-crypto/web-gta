import {expect,test} from 'vitest';
import {collectedTranslationCatalog,getGameLanguage,importRussianTranslations,setGameLanguage,translateGxt} from '../src/ui/localization';

test('collects actual GXT strings under their script keys',()=>{
 setGameLanguage('en',false);
 expect(translateGxt('TEST_MISSION_LINE','Meet me at the station.')).toBe('Meet me at the station.');
 const catalog=JSON.parse(collectedTranslationCatalog()) as {format:string;sourceStrings:Record<string,string>};
 expect(catalog.format).toBe('web-gta-translation-catalog-v1');
 expect(catalog.sourceStrings.TEST_MISSION_LINE).toBe('Meet me at the station.');
});

test('imports Russian mission translations and uses them in Russian mode',()=>{
 const count=importRussianTranslations(JSON.stringify({translations:{TEST_MISSION_LINE:'Встретимся на станции.'}}));
 expect(count).toBe(1);
 setGameLanguage('ru',false);
 expect(translateGxt('TEST_MISSION_LINE','Meet me at the station.')).toBe('Встретимся на станции.');
});

test('keeps native text as fallback when no translation exists',()=>{
 setGameLanguage('ru',false);
 expect(translateGxt('UNKNOWN_MISSION_LINE','The train is leaving.')).toBe('The train is leaving.');
 expect(getGameLanguage()).toBe('ru');
});
