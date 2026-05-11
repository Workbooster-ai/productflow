import { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import axios from '../api/axios';
import { useMutation, useQueryClient } from '@tanstack/react-query';

interface Task {
    id: number;
    title: string;
    status: string;
    task_type: string;
    story_points: number;
    assigned_to: number;
    assignee_name?: string;
    product_name?: string;
    feature_name?: string;
    requirement?: string;
    image_urls?: string[];
}

interface TaskKanbanProps {
    tasks: Task[];
    isLoading: boolean;
    onTaskClick?: (task: Task) => void;
}

const COLUMNS = [
    {
        id: 'todo',
        title: 'To Do',
        status: ['todo'],
        headerColor: 'bg-gray-600',
        bgColor: 'bg-gray-50'
    },
    {
        id: 'in_dev',
        title: 'In Dev',
        status: ['in_dev'],
        headerColor: 'bg-indigo-500',
        bgColor: 'bg-indigo-50'
    },
    {
        id: 'testing',
        title: 'Testing',
        status: ['testing'],
        headerColor: 'bg-blue-500',
        bgColor: 'bg-blue-50'
    },
    {
        id: 'demo',
        title: 'In Demo',
        status: ['demo'],
        headerColor: 'bg-purple-500',
        bgColor: 'bg-purple-50'
    },
    {
        id: 'completed',
        title: 'Completed',
        status: ['completed'],
        headerColor: 'bg-green-500',
        bgColor: 'bg-green-50'
    }
];

const TaskKanban = ({ tasks, isLoading, onTaskClick }: TaskKanbanProps) => {
    const queryClient = useQueryClient();
    const [columns, setColumns] = useState<{ [key: string]: Task[] }>({});

    // Initialize columns from tasks
    useEffect(() => {
        if (!tasks) return;

        const newColumns: { [key: string]: Task[] } = {
            todo: [],
            in_dev: [],
            testing: [],
            demo: [],
            completed: []
        };

        tasks.forEach(task => {
            const columnId = COLUMNS.find(col => col.status.includes(task.status))?.id || 'todo';
            newColumns[columnId].push(task);
        });

        setColumns(newColumns);
    }, [tasks]);

    const updateStatusMutation = useMutation({
        mutationFn: async ({ taskId, status }: { taskId: number; status: string }) => {
            return axios.patch(`/tasks/${taskId}/status`, { status });
        },
        onError: (error: any) => {
            console.error('Failed to update status:', error);
            alert('Failed to update task status. Refreshing...');
            // On error, refetch to revert to server state
            queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
            queryClient.invalidateQueries({ queryKey: ['all-tasks'] });
            queryClient.invalidateQueries({ queryKey: ['kanban-date-assignments'] });
        },
        onSuccess: () => {
            // Delay the refetch slightly so the DB has committed the change
            setTimeout(() => {
                queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
                queryClient.invalidateQueries({ queryKey: ['all-tasks'] });
                queryClient.invalidateQueries({ queryKey: ['kanban-date-assignments'] });
            }, 300);
        }
    });

    const onDragEnd = (result: DropResult) => {
        const { source, destination, draggableId } = result;

        if (!destination) return;

        if (
            source.droppableId === destination.droppableId &&
            source.index === destination.index
        ) {
            return;
        }

        const sourceColId = source.droppableId;
        const destColId = destination.droppableId;

        // Optimistic update
        const sourceTasks = Array.from(columns[sourceColId] || []);
        const destTasks = sourceColId === destColId ? sourceTasks : Array.from(columns[destColId] || []);

        const [movedTask] = sourceTasks.splice(source.index, 1);

        // Update task status locally
        const newStatus = destColId; // The column ID maps directly to the database status
        const optimisticallyUpdatedTask = { ...movedTask, status: newStatus };

        if (sourceColId === destColId) {
            sourceTasks.splice(destination.index, 0, optimisticallyUpdatedTask);
            setColumns({
                ...columns,
                [sourceColId]: sourceTasks
            });
        } else {
            destTasks.splice(destination.index, 0, optimisticallyUpdatedTask);
            setColumns({
                ...columns,
                [sourceColId]: sourceTasks,
                [destColId]: destTasks
            });
        }

        // Call API
        updateStatusMutation.mutate({
            taskId: parseInt(draggableId),
            status: newStatus
        });
    };

    if (isLoading) return <div>Loading board...</div>;

    return (
        <DragDropContext onDragEnd={onDragEnd}>
            <div className="flex h-full overflow-x-auto pb-4 gap-4">
                {COLUMNS.map(column => (
                    <div key={column.id} className={`flex-shrink-0 w-80 flex flex-col rounded-lg overflow-hidden max-h-[calc(100vh-280px)] ${column.bgColor}`}>
                        <div className={`p-3 font-semibold text-white flex justify-between items-center ${column.headerColor}`}>
                            <span>{column.title}</span>
                            <span className="bg-white/20 text-white text-xs px-2 py-1 rounded-full">
                                {columns[column.id]?.length || 0}
                            </span>
                        </div>
                        <Droppable droppableId={column.id}>
                            {(provided, snapshot) => (
                                <div
                                    {...provided.droppableProps}
                                    ref={provided.innerRef}
                                    className={`flex-1 p-2 min-h-[150px] overflow-y-auto transition-colors ${snapshot.isDraggingOver ? 'bg-black/5' : ''
                                        }`}
                                >
                                    {columns[column.id]?.map((task, index) => (
                                        <Draggable key={task.id} draggableId={String(task.id)} index={index}>
                                            {(provided, snapshot) => (
                                                <div
                                                    ref={provided.innerRef}
                                                    {...provided.draggableProps}
                                                    {...provided.dragHandleProps}
                                                    className={`bg-white p-3 mb-2 rounded shadow-sm border border-gray-200 cursor-pointer hover:shadow-md transition-shadow ${snapshot.isDragging ? 'opacity-70 rotate-2' : ''
                                                        }`}
                                                    onClick={() => onTaskClick && onTaskClick(task)}
                                                    style={{ ...provided.draggableProps.style }}
                                                >
                                                    <div className="text-xs text-gray-500 mb-1 line-clamp-1" title={`${task.product_name} > ${task.feature_name}`}>
                                                        {task.product_name} &gt; {task.feature_name?.substring(0, 15)}...
                                                    </div>
                                                    <h4 className="font-medium text-sm mb-2 text-gray-900 line-clamp-2">{task.title}</h4>

                                                    <div className="flex justify-between items-center mt-2">
                                                        <div className="flex items-center space-x-2">
                                                            <span className={`text-xs px-1.5 py-0.5 rounded capitalize ${task.task_type === 'bug' ? 'bg-red-100 text-red-800' :
                                                                task.task_type === 'dev' ? 'bg-blue-100 text-blue-800' :
                                                                    'bg-gray-100 text-gray-800'
                                                                }`}>
                                                                {task.task_type}
                                                            </span>
                                                            <span className="text-xs font-bold text-gray-500">{task.story_points} SP</span>
                                                        </div>
                                                        {task.assignee_name && (
                                                            <div className="w-6 h-6 rounded-full bg-primary text-white text-[10px] flex items-center justify-center" title={task.assignee_name}>
                                                                {task.assignee_name.charAt(0)}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </Draggable>
                                    ))}
                                    {provided.placeholder}
                                </div>
                            )}
                        </Droppable>
                    </div>
                ))}
            </div>
        </DragDropContext>
    );
};

export default TaskKanban;
