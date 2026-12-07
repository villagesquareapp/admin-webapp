"use client";

import { useState } from "react";
import { Dropdown, DropdownItem } from "flowbite-react";
import { HiOutlineDotsVertical } from "react-icons/hi";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { executeModeration } from "@/app/api/moderation";
import { EndLiveModal } from "./livestreamUi";

const LivestreamActions = ({ stream }: { stream: ILivestreams }) => {
  const router = useRouter();
  const [ending, setEnding] = useState(false);
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  const moderate = async (action: string, label: string, confirm?: boolean) => {
    if (confirm && !window.confirm(`${label} — are you sure?`)) return;
    const res = await executeModeration({ service_type: "livestream", target_id: stream.uuid, actions: [{ action }] });
    const result = (res?.data as { result?: string }[] | undefined)?.[0]?.result;
    if (res?.status && result === "executed") toast.success(label);
    else toast.error(res?.message || "Action failed");
    router.refresh();
  };

  return (
    <div className="flex justify-end" onClick={stop}>
      <Dropdown
        label=""
        inline
        dismissOnClick={false}
        renderTrigger={() => (
          <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
            <HiOutlineDotsVertical className="text-lg" />
          </button>
        )}
      >
        <DropdownItem onClick={() => router.push(`/dashboards/livestreams/${stream.uuid}`)}>View details</DropdownItem>
        {(stream.status === "live" || stream.status === "scheduled") && (
          <DropdownItem onClick={() => setEnding(true)}>End stream now</DropdownItem>
        )}
        <DropdownItem onClick={() => moderate("remove_content", "Stream taken down", true)}>Take down</DropdownItem>
        <DropdownItem onClick={() => moderate("restore_content", "Stream restored")}>Restore</DropdownItem>
      </Dropdown>
      <EndLiveModal
        streamId={stream.uuid}
        title={stream.title}
        open={ending}
        onClose={() => setEnding(false)}
        onDone={() => router.refresh()}
      />
    </div>
  );
};

export default LivestreamActions;
