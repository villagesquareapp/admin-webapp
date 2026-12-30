import Link from "next/link";
import { Icon } from "@iconify/react";
import { getRuleItems, getRulesPages } from "@/app/api/market-v2";
import {
  at,
  LoadError,
  MARKET_V2_NAV,
  PageHeader,
  Section,
  SubNav,
} from "../marketV2Ui";
import RuleItemsManager from "./RuleItemsManager";

const Page = async () => {
  const [items, pages] = await Promise.all([getRuleItems(), getRulesPages()]);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Rules and prohibited items"
        subtitle="What can't be sold on Marketsquare, what can only be sold on conditions, and the rules pages sellers and bidders read. Changes reach the apps within a minute and go in the staff log."
        back="/dashboards/markets"
      />
      <SubNav items={MARKET_V2_NAV} active="/dashboards/markets/rules" />
      <Section title="Rules pages">
        {pages?.status && pages.data ? (
          <div className="flex flex-col">
            {pages.data.map((p) => (
              <Link
                key={p.key}
                href={`/dashboards/markets/rules/${p.key}`}
                className="flex items-center justify-between gap-3 py-2.5 border-b border-ld last:border-0 hover:text-primary"
              >
                <span className="text-sm font-medium">{p.title}</span>
                <span className="flex items-center gap-3 text-xs text-darklink">
                  Version {p.version} · {at(p.updated_at)}
                  {p.updated_by?.name ? ` by ${p.updated_by.name}` : ""}
                  <Icon icon="solar:alt-arrow-right-linear" height={16} />
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-error">
            {pages?.message || "Couldn't load the pages"}
          </p>
        )}
      </Section>
      {items?.status && items.data ? (
        <RuleItemsManager items={items.data} />
      ) : (
        <LoadError message={items?.message} />
      )}
    </div>
  );
};

export default Page;
