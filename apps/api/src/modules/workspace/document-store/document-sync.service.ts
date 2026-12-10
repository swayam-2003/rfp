import { Injectable } from '@nestjs/common';
import { filter, Observable, Subject } from 'rxjs';
import { DocumentChangedEvent } from '../core/document-change.events';

@Injectable()
export class DocumentSyncService {
  private readonly changes$ = new Subject<DocumentChangedEvent>();

  notifyListeners(change: DocumentChangedEvent): void {
    this.changes$.next(change);
  }

  watchOrganization(organizationId: string): Observable<DocumentChangedEvent> {
    return this.changes$.pipe(
      filter((change) => change.organizationId === organizationId),
    );
  }
}