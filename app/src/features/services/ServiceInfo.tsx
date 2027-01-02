import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";

import type { Channel, Service } from "../../lib/api/catalogue";
import { useTexts } from "../../texts";
import { fontFamily } from "../../theme/fonts";
import { useTheme } from "../../theme/useTheme";
import { InfoRow } from "../../ui/InfoSheet";
import { channelOpening, openingWay, serviceOpening } from "../opening/opening";
import { useCatalogue } from "./CatalogueContext";
import { issuesUrl, KIND_BADGES } from "./catalogueRules";
import { FavouriteStar } from "./FavouriteStar";
import { useCatalogueText } from "./useCatalogueText";
import { PressableScale } from "../../ui/PressableScale";

type InfoHeadingProps = {
  name: string;
  byline: string;
  text?: string;
  /** Buttons beside the name, as the star of a service. */
  actions?: ReactNode;
};

/** The top of an info sheet: a name, who makes it, what it is. */
function InfoHeading({ name, byline, text, actions }: InfoHeadingProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.heading}>
      <View style={styles.nameRow}>
        <Text role="heading" style={[styles.name, { color: colors.ink }]}>
          {name}
        </Text>
        {actions}
      </View>
      <Text style={[styles.byline, { color: colors.muted }]}>{byline}</Text>
      {text !== undefined && <Text style={[styles.text, { color: colors.ink }]}>{text}</Text>}
    </View>
  );
}

/** A line that says how an entry opens. */
function OpensLine({ way }: { way: string }) {
  const { colors } = useTheme();
  return <Text style={[styles.opens, { color: colors.activeTint }]}>{way}</Text>;
}

/** An address of the info sheet, opened by the system: a code repository or its issues. */
function OutsideLink({ label, url }: { label: string; url: string }) {
  const { colors } = useTheme();
  return (
    <PressableScale role="link" onPress={() => void Linking.openURL(url)}>
      <Text style={[styles.link, { color: colors.activeTint }]}>{label}</Text>
    </PressableScale>
  );
}

/** The flag that opens the issues of a service's code, to report a problem with it. */
function ReportButton({ url }: { url: string }) {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <PressableScale
      role="link"
      aria-label={texts.infoSheet.report}
      onPress={() => void Linking.openURL(url)}
      hitSlop={8}
      style={styles.action}
    >
      <Ionicons name="flag-outline" size={22} color={colors.muted} aria-hidden />
    </PressableScale>
  );
}

/** The mark of a link that the university or the department runs. */
export function OfficialMark() {
  const { colors } = useTheme();
  const texts = useTexts();
  return (
    <View style={[styles.official, { backgroundColor: colors.activeBackground }]}>
      <Ionicons name="checkmark-circle" size={14} color={colors.activeTint} aria-hidden />
      <Text style={[styles.officialText, { color: colors.activeTint }]}>
        {texts.channels.official}
      </Text>
    </View>
  );
}

/**
 * The quarter of a service's info sheet: name, author, description and how it opens, with the
 * star and the flag that reports a problem at the top, always in sight.
 */
export function ServiceSummary({ service }: { service: Service }) {
  const texts = useTexts();
  const read = useCatalogueText();
  const { favourites, toggleFavourite } = useCatalogue();
  const opening = serviceOpening(service);
  const issues = issuesUrl(service.code);
  return (
    <>
      <InfoHeading
        name={read(service.name)}
        byline={service.author}
        text={read(service.description)}
        actions={
          <View style={styles.actions}>
            <FavouriteStar
              starred={favourites.has(service.id)}
              onPress={() => toggleFavourite(service)}
            />
            {issues !== null && <ReportButton url={issues} />}
          </View>
        }
      />
      {opening !== null && <OpensLine way={texts.opening.ways[openingWay(opening)]} />}
    </>
  );
}

/** The half of a service's info sheet: every detail. */
export function ServiceDetails({ service }: { service: Service }) {
  const { colors } = useTheme();
  const texts = useTexts();
  const read = useCatalogueText();
  const opening = serviceOpening(service);
  return (
    <View style={styles.details}>
      <InfoRow label={texts.infoSheet.author}>{service.author}</InfoRow>
      <InfoRow label={texts.infoSheet.kind}>
        <View style={styles.kind}>
          <Ionicons name={KIND_BADGES[service.kind]} size={16} color={colors.ink} aria-hidden />
          <Text style={[styles.text, { color: colors.ink }]}>
            {texts.services.kinds[service.kind]}
          </Text>
        </View>
      </InfoRow>
      {opening !== null && (
        <InfoRow label={texts.infoSheet.opens}>{texts.opening.ways[openingWay(opening)]}</InfoRow>
      )}
      <InfoRow label={texts.infoSheet.category}>
        {texts.services.categories[service.category]}
      </InfoRow>
      {service.tags.length > 0 && (
        <InfoRow label={texts.infoSheet.tags}>{service.tags.map(read).join(", ")}</InfoRow>
      )}
      {service.official && <OfficialMark />}
      <InfoRow label={texts.infoSheet.access}>{texts.profile.levels[service.access].name}</InfoRow>
      {service.code !== null && (
        <InfoRow label={texts.infoSheet.code}>
          <OutsideLink label={service.code} url={service.code} />
        </InfoRow>
      )}
    </View>
  );
}

/** The quarter of a link's info sheet: name, who runs it, how it opens, and its star. */
export function ChannelSummary({ channel }: { channel: Channel }) {
  const texts = useTexts();
  const read = useCatalogueText();
  const { favouriteChannels, toggleFavouriteChannel } = useCatalogue();
  return (
    <>
      <InfoHeading
        name={read(channel.name)}
        byline={texts.channels.runBy(channel.maintainer)}
        actions={
          <FavouriteStar
            starred={favouriteChannels.has(channel.id)}
            onPress={() => toggleFavouriteChannel(channel)}
          />
        }
      />
      <OpensLine way={texts.opening.ways[openingWay(channelOpening(channel))]} />
    </>
  );
}

/** The half of a link's info sheet: the platform, whether it is official, and its address. */
export function ChannelDetails({ channel }: { channel: Channel }) {
  const texts = useTexts();
  return (
    <View style={styles.details}>
      <InfoRow label={texts.channels.platform}>
        {texts.channels.platforms[channel.platform]}
      </InfoRow>
      {channel.official && <OfficialMark />}
      <InfoRow label={texts.infoSheet.address}>{channel.url}</InfoRow>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 2 },
  nameRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  name: { flex: 1, fontFamily: fontFamily.bold, fontSize: 20 },
  actions: { flexDirection: "row", alignItems: "center", gap: 4 },
  action: { padding: 4 },
  byline: { fontFamily: fontFamily.regular, fontSize: 14 },
  text: { fontFamily: fontFamily.regular, fontSize: 14 },
  opens: { fontFamily: fontFamily.semiBold, fontSize: 14 },
  link: { fontFamily: fontFamily.semiBold, fontSize: 14, textDecorationLine: "underline" },
  details: { gap: 8, marginTop: 8 },
  kind: { flexDirection: "row", alignItems: "center", gap: 6 },
  official: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  officialText: { fontFamily: fontFamily.semiBold, fontSize: 12 },
});
