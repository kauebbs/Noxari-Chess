import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { RosterBot } from '../../bots/roster';
import { initials } from '../../bots/roster';
import { BOT_AVATARS } from '../../bots/avatars';
import { FONT_FILES } from '../../theme';

/** Texto escuro sobre cores claras (amarelo, rosa…), branco sobre as escuras. */
function inkOn(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#303A35' : '#FFFFFF';
}

/**
 * Ícone de um bot do elenco: a imagem dele (quando existir em `BOT_AVATARS`) ou as iniciais
 * sobre a cor dele.
 */
export function BotAvatar({ bot, size = 56, radius }: { bot: RosterBot; size?: number; radius?: number }) {
  const r = radius ?? Math.round(size * 0.24);
  const img = BOT_AVATARS[bot.id];
  if (img) {
    return <Image source={img} style={{ width: size, height: size, borderRadius: r }} resizeMode="cover" accessibilityLabel={bot.name} />;
  }
  const ink = inkOn(bot.color);
  return (
    <View
      style={[styles.box, { width: size, height: size, borderRadius: r, backgroundColor: bot.color }]}
      accessibilityLabel={bot.name}
    >
      <Text style={[styles.text, { color: ink, fontSize: size * (initials(bot.name).length > 1 ? 0.36 : 0.46) }]}>
        {initials(bot.name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'rgba(0,0,0,0.18)',
  },
  text: {
    fontFamily: FONT_FILES.black,
    letterSpacing: 0.5,
  },
});
