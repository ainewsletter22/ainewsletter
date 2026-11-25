import { useState } from "react";
import searchIcon from "../assets/searchIconBAW.svg";
import editIcon from "../assets/editIcon.svg";
import viewIcon from "../assets/viewableIcon.svg";
import deleteIcon from "../assets/trashIcon.svg";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Folder {
    id: number;
    name: string;
    totalClients: number;
    createdDate: string;
}

function FolderTable({
    folders,
    onSelect,
    onEdit,
    onDelete,
    onAddFolder,
}: {
    folders: Folder[];
    onSelect: (f: Folder) => void;
    onEdit: (f: Folder) => void;
    onDelete: (id: number) => void;
    onAddFolder: () => void;
}) {
    const [search, setSearch] = useState("");
    const [show, setShow] = useState(8);
    const [page, setPage] = useState(1);

    const filtered = folders.filter((f) =>
        f.name.toLowerCase().includes(search.toLowerCase()),
    );
    const totalPages = Math.ceil(filtered.length / show);
    const paginated = filtered.slice((page - 1) * show, page * show);

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-8">
                    <h1 className="text-2xl font-bold text-gray-900">
                        Manage Clients
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">
                        Organize and manage your saved Clients
                    </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row flex-start items-baseline sm:items-center justify-between mb-4 ">
                    <button
                        onClick={onAddFolder}
                        className="flex items-center max-w-[170px] gap-2 bg-[#337DD3] hover:bg-[#0958b4] text-white text-sm font-semibold px-4 py-4 rounded-lg transition-colors shadow-sm cursor-pointer"
                    >
                        <span className="text-lg leading-none ">+</span> Add New
                        Folder
                    </button>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                                <img src={searchIcon} alt="Search" />
                            </span>
                            <input
                                className="pl-9 pr-4 py-4 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-full bg-white"
                                placeholder="Search..."
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500">Show</span>
                            <select
                                value={show}
                                onChange={(e) => {
                                    setShow(Number(e.target.value));
                                    setPage(1);
                                }}
                                className="border border-gray-200 rounded-lg px-4 py-4 text-sm focus:outline-none bg-white"
                            >
                                {[8, 16, 24].map((n) => (
                                    <option key={n}>{n}</option>
                                ))}
                            </select>
                            <span className="text-sm text-gray-500">
                                Entries
                            </span>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto ">
                    <table className="w-full min-w-[550px]">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-100">
                                {[
                                    "#",
                                    "My Client Folder",
                                    "Total Clients",
                                    "Created Date",
                                    "Actions",
                                ].map((h) => (
                                    <th
                                        key={h}
                                        className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-3"
                                    >
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        {/* <div className="flex min-h-[60vh] items-center justify-center">
                            <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
                        </div> */}

                        <tbody>
                            {paginated.map((f, i) => (
                                <tr
                                    key={f.id}
                                    className={`border-b border-gray-50 hover:bg-blue-50/30 transition-colors ${i % 2 === 0 ? "bg-white" : "bg-gray-50/40"}`}
                                >
                                    <td className="px-4 py-3 text-sm text-gray-500">
                                        {(page - 1) * show + i + 1}
                                    </td>
                                    <td className="px-4 py-3">
                                        <button
                                            onClick={() => onSelect(f)}
                                            className="text-sm text-blue-600 hover:text-blue-800 hover:underline font-medium text-left cursor-pointer"
                                        >
                                            {f.name}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3">
                                        <button
                                            onClick={() => onSelect(f)}
                                            className="text-sm text-blue-600 hover:underline"
                                        >
                                            {f.totalClients}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3 text-sm text-gray-600">
                                        {f.createdDate}
                                    </td>
                                    <td className="px-4 py-3 ">
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => onEdit(f)}
                                                className="p-2 rounded-lg hover:bg-blue-100 text-gray-400 hover:text-blue-600 transition-colors cursor-pointer"
                                                title="Edit"
                                            >
                                                <img
                                                    src={editIcon}
                                                    className="w-5 h-5"
                                                    alt="Edit"
                                                />
                                            </button>
                                            <button
                                                onClick={() => onDelete(f.id)}
                                                className="p-2 rounded-lg hover:bg-red-100 text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                                                title="Delete"
                                            >
                                                <img
                                                    src={deleteIcon}
                                                    className="w-5 h-5"
                                                    alt="Delete"
                                                />
                                            </button>
                                            <button
                                                onClick={() => onSelect(f)}
                                                className="p-2 rounded-lg hover:bg-blue-100 text-gray-400 hover:text-blue-600 transition-colors cursor-pointer"
                                                title="View"
                                            >
                                                <img
                                                    src={viewIcon}
                                                    className="w-5 h-5"
                                                    alt="View"
                                                />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div className="px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-end sm:justify-between gap-3 border-t border-gray-100">
                        <span className="text-sm text-gray-500 mr-8 sm:mr-0">
                            Showing {(page - 1) * show + 1} to{" "}
                            {Math.min(page * show, filtered.length)} of{" "}
                            {filtered.length} entries
                        </span>

                        <div className="flex items-center justify-end gap-1 w-full sm:w-auto">
                            <button
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="px-2 py-1 text-gray-400 enabled:hover:text-gray-700 disabled:opacity-30 enabled:cursor-pointer"
                            >
                                <ChevronLeft size={18} strokeWidth={1.8} />
                            </button>

                            {Array.from(
                                { length: Math.min(totalPages, 6) },
                                (_, i) => {
                                    let startPage = Math.max(
                                        1,
                                        Math.min(page - 2, totalPages - 5)
                                    );

                                    return startPage + i;
                                }
                            ).map((p) => (
                                <button
                                    key={p}
                                    onClick={() => setPage(p)}
                                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                                        p === page
                                            ? "bg-blue-600 text-white"
                                            : "text-gray-500 hover:bg-gray-100"
                                    }`}
                                >
                                    {p}
                                </button>
                            ))}

                            <button
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="px-2 py-1 text-gray-400 enabled:hover:text-gray-700 disabled:opacity-30 enabled:cursor-pointer"
                            >
                                <ChevronRight size={18} strokeWidth={1.8} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default FolderTable;
