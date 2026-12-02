from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, field_validator

from tools import tool

Priority = Literal['low', 'medium', 'high']
Status = Literal['pending', 'done', 'deleted']
TASK_FIELDS = 'id,title,notes,due_at,priority,category,status,notification_id,created_at,updated_at'


class Arguments(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)


class TaskFields(Arguments):
    title: str | None = Field(default=None, min_length=1, max_length=180)
    due_at: AwareDatetime | None = None
    priority: Priority | None = None
    category: str | None = Field(default=None, max_length=80)
    notes: str | None = Field(default=None, max_length=2000)

    @field_validator('title', 'priority', mode='before')
    @classmethod
    def non_nullable(cls, value):
        if value is None:
            raise ValueError('Omit this field to keep its default or current value.')
        return value

    @field_validator('due_at', mode='before')
    @classmethod
    def parse_offset_date(cls, value):
        if value is not None and not isinstance(value, (str, datetime)):
            raise ValueError('Use an ISO 8601 timestamp with an explicit UTC offset.')
        return value


class CreateTask(TaskFields):
    title: str = Field(min_length=1, max_length=180)


class TaskId(Arguments):
    task_id: UUID


class UpdateTask(TaskFields, TaskId):
    pass


class ListTasks(Arguments):
    query: str | None = Field(default=None, max_length=180)
    status: Status | None = None


def list_tasks(db, query=None, status=None):
    request = db.table('tasks').select(TASK_FIELDS)
    request = request.eq('status', status) if status else request.neq('status', 'deleted')
    if query:
        escaped = query.replace('\\', '\\\\').replace('%', '\\%').replace('_', '\\_')
        request = request.ilike('title', f'%{escaped}%')
    return {'tasks': request.order('due_at', nullsfirst=False).limit(50).execute().data}


def create_task(db, **values):
    return db.table('tasks').insert(values).execute().data[0]


def update_task(db, task_id, **values):
    if not values:
        raise ValueError('Provide at least one field to change.')
    result = db.table('tasks').update(values).eq('id', task_id).neq('status', 'deleted').execute().data
    return result[0] if result else None


def change_status(db, task_id, status):
    request = db.table('tasks').update({'status': status}).eq('id', task_id)
    if status == 'deleted':
        request = request.neq('status', 'deleted')
    else:
        request = request.eq('status', 'deleted' if status == 'pending' else 'pending')
    result = request.execute().data
    return result[0] if result else None


def complete_task(db, task_id):
    return change_status(db, task_id, 'done')


def delete_task(db, task_id):
    return change_status(db, task_id, 'deleted')


def restore_task(db, task_id):
    return change_status(db, task_id, 'pending')


FIELDS = {
    'title': {'type': 'string', 'minLength': 1, 'maxLength': 180},
    'due_at': {'type': ['string', 'null'], 'description': 'ISO 8601 with a UTC offset, or null to clear.'},
    'priority': {'type': 'string', 'enum': ['low', 'medium', 'high']},
    'category': {'type': ['string', 'null'], 'maxLength': 80},
    'notes': {'type': ['string', 'null'], 'maxLength': 2000},
}
TASK_ID = {'task_id': {'type': 'string', 'description': 'Task UUID returned by list_tasks.'}}
TASK_TOOLS = [
    tool('list_tasks', 'Find owned tasks by title and optional status. Defaults to non-deleted tasks.',
         {'query': {'type': 'string'}, 'status': {'type': 'string', 'enum': ['pending', 'done', 'deleted']}}),
    tool('create_task', 'Add a task with an optional due time and details.', FIELDS, ('title',)),
    tool('update_task', 'Edit or reschedule a task. Send only fields that should change.',
         {**TASK_ID, **FIELDS}, ('task_id',)),
    tool('complete_task', 'Mark a task done.', TASK_ID, ('task_id',)),
    tool('delete_task', 'Soft-delete a task. It can be restored.', TASK_ID, ('task_id',)),
    tool('restore_task', 'Restore a soft-deleted task to its previous status.', TASK_ID, ('task_id',)),
]
DB_FUNCTIONS = {
    'list_tasks': (list_tasks, ListTasks),
    'create_task': (create_task, CreateTask),
    'update_task': (update_task, UpdateTask),
    'complete_task': (complete_task, TaskId),
    'delete_task': (delete_task, TaskId),
    'restore_task': (restore_task, TaskId),
}
