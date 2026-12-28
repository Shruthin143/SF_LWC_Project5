import { LightningElement, wire, track } from 'lwc';
import createNoteRecord from '@salesforce/apex/NoteTakingController.createNoteRecord';
import updateNoteRecord from '@salesforce/apex/NoteTakingController.updateNoteRecord';
import delteNoteRecord from '@salesforce/apex/NoteTakingController.delteNoteRecord';
import getNotes from '@salesforce/apex/NoteTakingController.getNotes';
import {refreshApex} from '@salesforce/apex'
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import Toast from 'lightning/toast'
import LightningConfirm from 'lightning/confirm'
const DEFAULT_NOTE_FORM = {
    Name:"",
    Note_Description__c: ""
}
export default class NoteTakingApp extends LightningElement {
    showModal=false
    selectedRecordId;
    noteRecord = DEFAULT_NOTE_FORM
    noteList = []
    wiredNoteResult
    formats = [
    "font",
    "size",
    "bold",
    "italic",
    "underline",
    "strike",
    "list",
    "indent",
    "align",
    "link",
    "image",
    "clean",
    "table",
    "header",
    "color",
  ];

    get isFormInvalid(){
        return !(this.noteRecord && this.noteRecord.Note_Description__c && this.noteRecord.Name);
    }

    get ModalName(){
        return this.selectedRecordId ? "Update Note" : "Add Note";
    }
    @wire(getNotes)
    noteListInfo(result){
        this.wiredNoteResult = result
        const {data, error} = this.wiredNoteResult;
        if(data){
            console.log(JSON.stringify(data));
            this.noteList = data.map(item => {
                let formatedDate = new Date(item.LastModifiedDate).toDateString();
                return {...item, formatedDate}
            })
        }else{
            console.error(error);
            this.failToast();
        }
    }

    createNoteHandler(){
        this.showModal = true
        console.log(this.showModal)
    }

    closeModalHandler(){
        this.showModal= false;
        this.selectedRecordId = null;
        this.noteRecord = DEFAULT_NOTE_FORM;
    }

    changeHandler(event){
        const {name, value} = event.target;
        this.noteRecord = {...this.noteRecord, [name]:value};
        console.log(this.noteRecord)
    }
    formsubmitHandler(event){
        event.preventDefault();
        console.log("this.noteRecord", this.noteRecord);        
        if(this.selectedRecordId){
            this.updateNote(this.selectedRecordId);
        }else{
            this.createNote();
        }
    }

    createNote(){
        createNoteRecord({title: this.noteRecord.Name, description: this.noteRecord.Note_Description__c})
        .then(res =>{
            this.showModal = false;
            // this.showToast('Success', 'Record created successfully!', 'success');
            this.successToast();
            this.refresh();
        } )
        .catch(err => {
            console.error(err.message.body);
            // this.showToast('Error', 'Failed to save the record!', 'error');
            this.failToast();
        });
    }

    successToast(){
        Toast.show({
                label: 'Success',
                message: 'Record created successfully!',
                variant: 'success'
            }, this);
    }
    failToast(){
        Toast.show({
            label: 'Error',
            message: 'Failed to create a record',
            variant: 'error'
        }, this);
    }

    editNoteHandler(event){
        const noteId = event.currentTarget.dataset.id;
        console.log('Selected Note ID:', noteId);
        const noteRecord = this.noteList.find(item => item.Id === noteId);
        this.noteRecord = {
            Name: noteRecord.Name,
            Note_Description__c: noteRecord.Note_Description__c
        }
        this.selectedRecordId = noteId;
        this.showModal= true;
    }

    updateNote(noteId){
        const {Name, Note_Description__c} = this.noteRecord;
        updateNoteRecord({"noteId":noteId, "title":Name, "description":Note_Description__c})
        .then(() => {
            this.successToast();
            this.closeModalHandler();
            this.refresh();

        }).catch(err => {
            console.error("error in updating", err);
            this.failToast();
        });
    }

    refresh(){
        return refreshApex(this.wiredNoteResult);
    }

    deleteNoteHandler(event){
        console.log(JSON.stringify(event.currentTarget.dataset));
        this.selectedRecordId = event.currentTarget.dataset.id;
        console.log('Record to delete '+event.currentTarget.dataset.id);
        this.handleConfirm();
    }

    async handleConfirm(){
        const result = await LightningConfirm.open({
            message:'Are you sure you want to delete this note?',
            variant:'headerless',
            label:'Delete Confirmation'
        })

        if(result){
            this.deleteHandler()
        }
    }
    deleteHandler(){
        delteNoteRecord({noteid: this.selectedRecordId}).then(() => {
            this.showModal = false;
            this.selectedRecordId = null;
            this.successToast();
            this.refresh();
        }).catch(error => {
            console.error("Error in deletion", error)
            this.showToast(error.message.body, 'error');
        })
    }
}