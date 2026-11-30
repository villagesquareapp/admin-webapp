"use client";
import {
  IconArrowLeft,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconDatabaseOff,
} from "@tabler/icons-react";
import { flexRender, useTable } from "@tanstack/react-table";
import { appTableFeatures } from "@/utils/table";
import { Dropdown, DropdownItem, Select, Spinner } from "flowbite-react";
import { Button } from "@/app/components/shared/Button";
import { useQueryNavigation } from "@/app/context/queryNavigation";
import { useRouter, useSearchParams } from "next/navigation";
import React from "react";
import { HiOutlineDotsVertical } from "react-icons/hi";
import CardBox from "./CardBox";

// Add this interface for filter dropdowns
interface FilterDropdown {
  label: string;
  key: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
}

function ReusableTable({
  tableData,
  columns,
  totalPages = 1,
  currentPage = 1,
  pageSize = 20,
  dropdownItems,
  tableTitle,
  backTo,
  onRowClick,
  filterDropdowns,
  extraButtons,
  dense = false,
  compactTitle = false,
  paginated = true,
}: {
  tableData: any[];
  columns: any[];
  totalPages?: number;
  currentPage?: number;
  pageSize?: number;
  dropdownItems?: string[];
  tableTitle?: string;
  backTo?: string;
  extraButtons?: React.ReactNode;
  onRowClick?: (row: any) => void;
  filterDropdowns?: FilterDropdown[];
  dense?: boolean;
  compactTitle?: boolean;
  // False for short lists that come back whole: hides the page controls.
  paginated?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isPending, replaceQuery } = useQueryNavigation();

  // Add state for each filter
  const [filterValues, setFilterValues] = React.useState<{ [key: string]: string }>({});

  // Initialize filter values
  React.useEffect(() => {
    if (filterDropdowns) {
      const initialValues: { [key: string]: string } = {};
      filterDropdowns.forEach((filter) => {
        initialValues[filter.label] = filter.defaultValue || "";
      });
      setFilterValues(initialValues);
    }
  }, [filterDropdowns]);

  // Handle filter change
  const handleFilterChange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());

    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }

    // Reset to first page when filter changes
    params.set("page", "1");

    replaceQuery(params);
  };

  // Paging is server-side: the controls below use currentPage and totalPages.
  const table = useTable({
    features: appTableFeatures,
    data: tableData,
    columns,
  });

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(newPage));
    params.set("limit", String(pageSize));

    replaceQuery(params);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", "1");
    params.set("limit", String(newPageSize));

    replaceQuery(params);
  };

  return (
    <>
      <CardBox className="border rounded-md md:rounded-3xl  shadow-md border-ld overflow-hidden">
        {(backTo || tableTitle || filterDropdowns || extraButtons || dropdownItems) && (
        <div className="flex md:items-center md:justify-between mb-2.5">
          <div className="flex items-center gap-4 w-full justify-between flex-col md:flex-row md:flex-wrap">
            {(backTo || tableTitle) && (
              <div className="flex items-center gap-2 shrink-0">
                {backTo && (
                  <button
                    onClick={() => router.push(backTo)}
                    className="p-1.5 -ml-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-darklink"
                    aria-label="Back"
                  >
                    <IconArrowLeft size={20} />
                  </button>
                )}
                {tableTitle && <h5 className={compactTitle ? "text-sm font-semibold text-dark dark:text-white" : "card-title"}>{tableTitle}</h5>}
              </div>
            )}
            <div className="flex items-center gap-3 flex-col md:flex-row md:flex-wrap ml-auto justify-end">
              {/* Add the filter dropdowns */}
              {filterDropdowns && (
                <div className="flex items-center gap-3 flex-col md:flex-row md:flex-wrap">
                  {filterDropdowns.map((filter, index) => (
                    <div key={index} className="min-w-[200px]">
                      <Select
                        value={searchParams.get(filter.key) || ""}
                        onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                        className="rounded-lg"
                        theme={{
                          field: {
                            select: {
                              base: "block w-full border disabled:cursor-not-allowed disabled:opacity-50 focus:ring-2 rounded-lg",
                              colors: {
                                gray: "bg-gray-50 border-gray-300 text-gray-900 focus:border-primary focus:ring-primary dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 dark:focus:border-primary dark:focus:ring-primary",
                              },
                            },
                          },
                        }}
                      >
                        {filter.options.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                  ))}
                </div>
              )}
              {extraButtons}
            </div>

            {/* Move the existing dropdown to the right */}
            {dropdownItems && (
              <div>
                <Dropdown
                  label=""
                  dismissOnClick={false}
                  renderTrigger={() => (
                    <span className="h-9 w-9 flex justify-center items-center rounded-full hover:bg-lightprimary hover:text-primary cursor-pointer">
                      <HiOutlineDotsVertical size={22} />
                    </span>
                  )}
                >
                  {dropdownItems?.map((items, index) => {
                    return <DropdownItem key={index}>{items}</DropdownItem>;
                  })}
                </Dropdown>
              </div>
            )}
          </div>
        </div>
        )}

        <div className="relative overflow-x-auto" aria-busy={isPending}>
          {isPending && (
            <div className="absolute inset-x-0 top-12 z-10 flex justify-center pointer-events-none">
              <Spinner size="lg" aria-label="Loading" />
            </div>
          )}
          <table className="min-w-full">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className={`text-ld font-semibold text-left border-b border-ld ${
                        dense ? "text-[13px] px-3 py-1.5" : "text-[15px] px-4 py-2.5"
                      }`}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody
              className={`divide-y divide-border dark:divide-darkborder transition-opacity ${
                isPending ? "opacity-40 pointer-events-none" : ""
              }`}
            >
              {table.getRowModel().rows.length > 0 ? (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors cursor-pointer hover:bg-gray-800/10 dark:hover:bg-gray-50/10"
                    onClick={() => onRowClick?.(row.original)}
                  >
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id} className={`whitespace-nowrap ${dense ? "py-1.5 px-3" : "py-2 px-4"}`}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="text-center py-8 text-gray-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <IconDatabaseOff className="w-12 h-12 text-gray-400" />
                      <p className="text-lg font-medium">No data available</p>
                      <p className="text-sm text-gray-400">
                        There are no records to display at the moment.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {paginated && (
        <div className="sm:flex sm:flex-wrap gap-2 pt-3 items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-gray-700">{tableData.length} Rows</h1>
          </div>
          <div className="sm:flex sm:flex-wrap items-center gap-2">
            <div className="flex">
              <h2 className="text-gray-700 pe-1">Page</h2>
              <h2 className="font-semibold text-gray-900">
                {currentPage} of {totalPages}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              | Go to page:
              <input
                type="number"
                min="1"
                max={totalPages}
                value={currentPage}
                onChange={(e) => {
                  const page = e.target.value ? Number(e.target.value) : 1;
                  handlePageChange(page);
                }}
                className="w-16 form-control-input"
              />
            </div>
            <select
              value={pageSize}
              onChange={(e) => {
                handlePageSizeChange(Number(e.target.value));
              }}
              className="border w-24 h-10 rounded-md bg-gray-100 dark:bg-gray-800"
            >
              {[20, 40, 60, 80, 100,].map((size) => (
                <option key={size} value={size} className="bg-gray-100 dark:bg-gray-800">
                  {size}
                </option>
              ))}
            </select>
            <div className="flex gap-2 mt-2 md:m-0">
              <Button
                size="small"
                onClick={() => handlePageChange(1)}
                disabled={currentPage === 1}
              >
                <IconChevronsLeft className="text-ld" size={20} />
              </Button>
              <Button
                size="small"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                <IconChevronLeft className="text-ld" size={20} />
              </Button>
              <Button
                size="small"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                <IconChevronRight className="text-ld" size={20} />
              </Button>
              <Button
                size="small"
                onClick={() => handlePageChange(totalPages)}
                disabled={currentPage === totalPages}
              >
                <IconChevronsRight className="text-ld" size={20} />
              </Button>
            </div>
          </div>
        </div>
        )}
      </CardBox>
    </>
  );
}

export default ReusableTable;
