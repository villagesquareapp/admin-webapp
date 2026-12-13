import React, { Suspense } from "react";
import { getRandomUsers } from "@/app/api/user";
import RandomUserTable from "./RandomUserTable";
import SuiteHeader from "../business-suite/SuiteHeader";
export const dynamic = "force-dynamic";

const Page = async () => {
  return (
    <>
      <div className="col-span-12 flex flex-col gap-5">
        <SuiteHeader
          title="Cowry transfer"
          subtitle="Staff send Cowries to the people picked here. Not the same as Fair share in lives."
          back="/dashboards/wallets"
        />
        <Suspense fallback={<div>Loading users...</div>}>
          <RandomUserTable
          // totalPages={randomUsers?.data || 1}
          // currentPage={page}
          // pageSize={limit}
          />
        </Suspense>
      </div>
    </>
  );
};

export default Page;
