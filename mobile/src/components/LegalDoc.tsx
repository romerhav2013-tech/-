import { router } from 'expo-router';
import type { Bilingual } from '@/domain/types';
import { LEGAL_UPDATED } from '@/content/legal';
import { L, t } from '@/lib/i18n';
import { space } from '@/lib/theme';
import { ModalHeader, Screen, Txt } from './ui';

export function LegalDoc({ doc }: { doc: { title: Bilingual; sections: { h: Bilingual; p: Bilingual }[] } }) {
  return (
    <Screen>
      <ModalHeader title={L(doc.title)} onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Txt v="caption" dim>
        {t('legal.updated', { date: LEGAL_UPDATED })}
      </Txt>
      {doc.sections.map((s) => (
        <Txt key={s.h.en} style={{ marginTop: space.lg }}>
          <Txt bold v="bodyLg">
            {L(s.h)}
            {'\n'}
          </Txt>
          <Txt>{L(s.p)}</Txt>
        </Txt>
      ))}
    </Screen>
  );
}
